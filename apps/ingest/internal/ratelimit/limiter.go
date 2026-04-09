package ratelimit

import (
	"sync"
	"time"
)

type bucket struct {
	tokens   float64
	lastFill time.Time
}

// Limiter is a per-key token-bucket rate limiter.
type Limiter struct {
	mu    sync.Mutex
	store map[string]*bucket
	rps   float64
	burst int
}

func New(rps float64, burst int) *Limiter {
	return &Limiter{
		store: make(map[string]*bucket),
		rps:   rps,
		burst: burst,
	}
}

func (l *Limiter) Allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	b, ok := l.store[key]
	if !ok {
		b = &bucket{tokens: float64(l.burst), lastFill: now}
		l.store[key] = b
	}

	elapsed := now.Sub(b.lastFill).Seconds()
	b.tokens += elapsed * l.rps
	if b.tokens > float64(l.burst) {
		b.tokens = float64(l.burst)
	}
	b.lastFill = now

	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}
