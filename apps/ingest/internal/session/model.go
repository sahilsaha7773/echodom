package session

import (
	"encoding/json"
	"time"
)

type Session struct {
	ID          string          `json:"id"`
	ProjectID   string          `json:"project_id"`
	BrowserInfo json.RawMessage `json:"browser_info"`
	CreatedAt   time.Time       `json:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at"`
}
