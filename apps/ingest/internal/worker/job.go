package worker

import "encoding/json"

// Job is the internal unit of work pushed to the worker queue.
type Job struct {
	ProjectID string
	SessionID string
	Events    []JobEvent
}

// JobEvent mirrors the ingest event shape for queue transport.
type JobEvent struct {
	EventID   string
	Timestamp int64
	Type      string
	Data      json.RawMessage
}
