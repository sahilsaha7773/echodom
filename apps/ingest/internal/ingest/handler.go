package ingest

import (
	"log/slog"

	"github.com/gofiber/fiber/v3"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/auth"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/metrics"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/ratelimit"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/worker"
)

type Handler struct {
	auth    *auth.Service
	limiter *ratelimit.Limiter
	pool    *worker.Pool
}

func NewHandler(authSvc *auth.Service, limiter *ratelimit.Limiter, pool *worker.Pool) *Handler {
	return &Handler{auth: authSvc, limiter: limiter, pool: pool}
}

func (h *Handler) Handle(c fiber.Ctx) error {
	m := metrics.Global

	if !h.pool.IsDBHealthy() {
		m.DBOverloaded.Add(1)
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
			"error": "server overloaded, retry later",
		})
	}

	var req Request
	if err := c.Bind().JSON(&req); err != nil {
		m.BadRequest.Add(1)
		slog.Warn("malformed payload", "error", err)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid JSON payload",
		})
	}

	if req.ProjectID == "" || req.SessionID == "" || len(req.Events) == 0 {
		m.BadRequest.Add(1)
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "projectId, sessionId, and events are required",
		})
	}

	for i, ev := range req.Events {
		if ev.EventID == "" || ev.Type == "" {
			m.BadRequest.Add(1)
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "each event must have eventId and type",
				"index": i,
			})
		}
	}

	project, err := h.auth.GetProject(c.Context(), req.ProjectID)
	if err != nil {
		m.Forbidden.Add(1)
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"error": "unknown project",
		})
	}

	origin := c.Get("Origin")
	if !auth.CheckOrigin(project, origin) {
		m.Forbidden.Add(1)
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"error": "origin not allowed",
		})
	}

	if !h.limiter.Allow(req.ProjectID) {
		m.RateLimited.Add(1)
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
			"error": "rate limit exceeded",
		})
	}

	events := make([]worker.JobEvent, len(req.Events))
	for i, ev := range req.Events {
		events[i] = worker.JobEvent{
			EventID:   ev.EventID,
			Timestamp: ev.Timestamp,
			Type:      ev.Type,
			Data:      ev.Data,
		}
	}

	if !h.pool.Enqueue(worker.Job{
		ProjectID: req.ProjectID,
		SessionID: req.SessionID,
		Events:    events,
	}) {
		m.QueueFull.Add(1)
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
			"error": "ingestion queue full, retry later",
		})
	}

	m.Accepted.Add(1)
	m.EventsEnqueued.Add(int64(len(req.Events)))
	return c.SendStatus(fiber.StatusAccepted)
}
