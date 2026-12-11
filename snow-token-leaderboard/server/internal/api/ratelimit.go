package api

import (
	"sync"
	"time"
)

type rateEntry struct {
	start time.Time
	count int
}

type rateLimiter struct {
	limit       int
	window      time.Duration
	now         func() time.Time
	mu          sync.Mutex
	entries     map[string]rateEntry
	lastCleanup time.Time
}

func newRateLimiter(limit int, window time.Duration, now func() time.Time) *rateLimiter {
	return &rateLimiter{
		limit:       limit,
		window:      window,
		now:         now,
		entries:     make(map[string]rateEntry),
		lastCleanup: now(),
	}
}

func (l *rateLimiter) allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	current := l.now()
	if current.Sub(l.lastCleanup) >= l.window {
		l.cleanup(current)
		l.lastCleanup = current
	}
	entry, seen := l.entries[key]
	if !seen || current.Sub(entry.start) >= l.window {
		l.entries[key] = rateEntry{start: current, count: 1}
		return true
	}
	if entry.count >= l.limit {
		return false
	}
	entry.count++
	l.entries[key] = entry
	return true
}

func (l *rateLimiter) cleanup(current time.Time) {
	for key, entry := range l.entries {
		if current.Sub(entry.start) >= l.window {
			delete(l.entries, key)
		}
	}
}
