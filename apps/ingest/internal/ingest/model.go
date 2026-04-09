package ingest

import "encoding/json"

// Request matches the SDK's BatchPayload shape exactly.
type Request struct {
	BatchID   string  `json:"batchId"`
	ProjectID string  `json:"projectId"`
	SessionID string  `json:"sessionId"`
	Events    []Event `json:"events"`
}

type Event struct {
	EventID   string          `json:"eventId"`
	Timestamp int64           `json:"timestamp"`
	Type      string          `json:"type"`
	Data      json.RawMessage `json:"data"`
}
