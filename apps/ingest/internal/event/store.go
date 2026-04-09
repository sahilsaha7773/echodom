package event

import (
	"context"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

// BulkInsert inserts events with ON CONFLICT DO NOTHING for idempotency.
func (s *Store) BulkInsert(ctx context.Context, events []FlatEvent) error {
	if len(events) == 0 {
		return nil
	}

	var b strings.Builder
	b.WriteString("INSERT INTO events (event_id, project_id, session_id, timestamp, event_type, payload) VALUES ")

	args := make([]any, 0, len(events)*6)
	for i, e := range events {
		if i > 0 {
			b.WriteString(", ")
		}
		base := i * 6
		fmt.Fprintf(&b, "($%d, $%d, $%d, $%d, $%d, $%d)",
			base+1, base+2, base+3, base+4, base+5, base+6)
		args = append(args, e.EventID, e.ProjectID, e.SessionID, e.Timestamp, e.EventType, e.Payload)
	}
	b.WriteString(" ON CONFLICT (event_id) DO NOTHING")

	_, err := s.pool.Exec(ctx, b.String(), args...)
	return err
}

const maxPageSize = 500

func (s *Store) ListBySession(ctx context.Context, sessionID string, limit, offset int) ([]FlatEvent, error) {
	if limit <= 0 || limit > maxPageSize {
		limit = maxPageSize
	}
	if offset < 0 {
		offset = 0
	}

	rows, err := s.pool.Query(ctx, `
		SELECT event_id, project_id, session_id, timestamp, event_type, payload
		FROM events
		WHERE session_id = $1
		ORDER BY timestamp ASC, event_id ASC
		LIMIT $2 OFFSET $3
	`, sessionID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []FlatEvent
	for rows.Next() {
		var e FlatEvent
		if err := rows.Scan(&e.EventID, &e.ProjectID, &e.SessionID, &e.Timestamp, &e.EventType, &e.Payload); err != nil {
			return nil, err
		}
		events = append(events, e)
	}
	return events, rows.Err()
}
