package event

import "encoding/json"

// FlatEvent is the denormalized form ready for bulk DB insertion.
type FlatEvent struct {
	EventID   string
	ProjectID string
	SessionID string
	Timestamp int64
	EventType string
	Payload   json.RawMessage
}
