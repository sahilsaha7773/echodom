package worker

import (
	"context"
	"encoding/json"
	"log/slog"
	"sync"
	"sync/atomic"
	"time"

	"github.com/sahilsaha7773/echodom/apps/ingest/internal/event"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/session"
)

type Pool struct {
	queue         chan Job
	sessions      *session.Store
	events        *event.Store
	batchMax      int
	flushInterval time.Duration
	workerCount   int
	wg            sync.WaitGroup
	cancel        context.CancelFunc
	dbHealthy     atomic.Bool
}

func NewPool(sessions *session.Store, events *event.Store, queueSize, workerCount, batchMax int, flushInterval time.Duration) *Pool {
	p := &Pool{
		queue:         make(chan Job, queueSize),
		sessions:      sessions,
		events:        events,
		batchMax:      batchMax,
		flushInterval: flushInterval,
		workerCount:   workerCount,
	}
	p.dbHealthy.Store(true)
	return p
}

// Enqueue pushes a job onto the work queue. Returns false if the queue is full.
func (p *Pool) Enqueue(job Job) bool {
	select {
	case p.queue <- job:
		return true
	default:
		return false
	}
}

func (p *Pool) QueueLen() int     { return len(p.queue) }
func (p *Pool) IsDBHealthy() bool { return p.dbHealthy.Load() }

func (p *Pool) Start(ctx context.Context) {
	ctx, p.cancel = context.WithCancel(ctx)
	for i := range p.workerCount {
		p.wg.Add(1)
		go p.runWorker(ctx, i)
	}
	slog.Info("worker pool started", "workers", p.workerCount, "queue_capacity", cap(p.queue))
}

func (p *Pool) Stop() {
	p.cancel()
	p.wg.Wait()
	slog.Info("worker pool stopped")
}

func (p *Pool) runWorker(ctx context.Context, id int) {
	defer p.wg.Done()

	ticker := time.NewTicker(p.flushInterval)
	defer ticker.Stop()

	var batch []Job

	for {
		select {
		case <-ctx.Done():
			if len(batch) > 0 {
				p.flushBatch(context.Background(), batch)
			}
			return

		case job := <-p.queue:
			batch = append(batch, job)
			if countEvents(batch) >= p.batchMax {
				p.flushBatch(ctx, batch)
				batch = nil
			}

		case <-ticker.C:
			if len(batch) > 0 {
				p.flushBatch(ctx, batch)
				batch = nil
			}
		}
	}
}

func countEvents(batch []Job) int {
	n := 0
	for _, j := range batch {
		n += len(j.Events)
	}
	return n
}

func (p *Pool) flatten(batch []Job) (map[string]Job, []event.FlatEvent) {
	sessions := make(map[string]Job)
	var flat []event.FlatEvent

	for _, job := range batch {
		sessions[job.SessionID] = job
		for _, ev := range job.Events {
			flat = append(flat, event.FlatEvent{
				EventID:   ev.EventID,
				ProjectID: job.ProjectID,
				SessionID: job.SessionID,
				Timestamp: ev.Timestamp,
				EventType: ev.Type,
				Payload:   ev.Data,
			})
		}
	}
	return sessions, flat
}

func (p *Pool) flushBatch(ctx context.Context, batch []Job) {
	start := time.Now()
	sessions, flat := p.flatten(batch)

	for sid, job := range sessions {
		browserInfo, _ := json.Marshal(map[string]string{})
		if err := p.sessions.Upsert(ctx, sid, job.ProjectID, browserInfo); err != nil {
			slog.Error("upsert session failed", "session_id", sid, "error", err)
			p.dbHealthy.Store(false)
			p.retryWithBackoff(ctx, batch)
			return
		}
	}

	if err := p.events.BulkInsert(ctx, flat); err != nil {
		slog.Error("bulk insert failed", "events", len(flat), "error", err)
		p.dbHealthy.Store(false)
		p.retryWithBackoff(ctx, batch)
		return
	}

	p.dbHealthy.Store(true)
	slog.Info("batch flushed",
		"worker_jobs", len(batch),
		"events", len(flat),
		"duration_ms", time.Since(start).Milliseconds(),
	)
}

func (p *Pool) retryWithBackoff(ctx context.Context, batch []Job) {
	backoff := 100 * time.Millisecond
	const maxBackoff = 5 * time.Second
	const maxRetries = 5

	for attempt := range maxRetries {
		select {
		case <-ctx.Done():
			return
		case <-time.After(backoff):
		}

		slog.Info("retrying batch", "attempt", attempt+1)
		sessions, flat := p.flatten(batch)

		sessionOK := true
		for sid, job := range sessions {
			browserInfo, _ := json.Marshal(map[string]string{})
			if err := p.sessions.Upsert(ctx, sid, job.ProjectID, browserInfo); err != nil {
				slog.Error("retry upsert session failed", "attempt", attempt+1, "error", err)
				sessionOK = false
				break
			}
		}
		if !sessionOK {
			backoff = min(backoff*2, maxBackoff)
			continue
		}

		if err := p.events.BulkInsert(ctx, flat); err != nil {
			slog.Error("retry bulk insert failed", "attempt", attempt+1, "error", err)
			backoff = min(backoff*2, maxBackoff)
			continue
		}

		p.dbHealthy.Store(true)
		slog.Info("retry succeeded", "attempt", attempt+1)
		return
	}

	slog.Error("batch dropped after max retries", "jobs", len(batch))
}
