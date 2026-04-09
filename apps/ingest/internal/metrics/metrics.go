package metrics

import "sync/atomic"

// Counters tracks lightweight operational metrics logged periodically.
type Counters struct {
	Accepted       atomic.Int64
	BadRequest     atomic.Int64
	Forbidden      atomic.Int64
	RateLimited    atomic.Int64
	QueueFull      atomic.Int64
	DBOverloaded   atomic.Int64
	EventsEnqueued atomic.Int64
}

var Global = &Counters{}
