package middleware

import (
	"net/http"
	"sync"
	"time"

	"spaceReservation/internal/handlers"

	"golang.org/x/time/rate"
)

// RateLimiter implements rate limiting using a token bucket algorithm
type RateLimiter struct {
	limiters map[string]*rate.Limiter
	mu       sync.RWMutex
	rate     rate.Limit
	burst    int
	cleanup  *time.Ticker
}

// NewRateLimiter creates a new rate limiter
// requestsPerSecond: number of requests allowed per second
// burst: maximum burst size (allows short bursts above the rate)
func NewRateLimiter(requestsPerSecond float64, burst int) *RateLimiter {
	rl := &RateLimiter{
		limiters: make(map[string]*rate.Limiter),
		rate:     rate.Limit(requestsPerSecond),
		burst:    burst,
		cleanup:  time.NewTicker(10 * time.Minute), // Clean up old limiters every 10 minutes
	}

	// Start cleanup goroutine
	go rl.cleanupLimiters()

	return rl
}

// cleanupLimiters periodically removes old limiters to prevent memory leaks
func (rl *RateLimiter) cleanupLimiters() {
	for range rl.cleanup.C {
		rl.mu.Lock()
		// Remove limiters older than 1 hour (simple approach: just clear all)
		// In production, you might want to track last access time
		if len(rl.limiters) > 1000 {
			// Clear map if it gets too large (simple cleanup strategy)
			rl.limiters = make(map[string]*rate.Limiter)
		}
		rl.mu.Unlock()
	}
}

// getLimiter returns a rate limiter for the given key (IP address or user ID)
func (rl *RateLimiter) getLimiter(key string) *rate.Limiter {
	rl.mu.RLock()
	limiter, exists := rl.limiters[key]
	rl.mu.RUnlock()

	if !exists {
		rl.mu.Lock()
		// Double-check after acquiring write lock
		limiter, exists = rl.limiters[key]
		if !exists {
			limiter = rate.NewLimiter(rl.rate, rl.burst)
			rl.limiters[key] = limiter
		}
		rl.mu.Unlock()
	}

	return limiter
}

// getClientKey extracts a unique identifier for the client
// Priority: User ID from context > IP address
func (rl *RateLimiter) getClientKey(r *http.Request) string {
	// Try to get user ID from context first (if authenticated)
	if userID, ok := handlers.GetUserID(r.Context()); ok && userID != "" {
		return "user:" + userID
	}

	// Fall back to IP address
	ip := r.RemoteAddr
	// Extract IP from X-Forwarded-For header if behind a proxy
	if forwarded := r.Header.Get("X-Forwarded-For"); forwarded != "" {
		ip = forwarded
	} else if realIP := r.Header.Get("X-Real-IP"); realIP != "" {
		ip = realIP
	}

	return "ip:" + ip
}

// Middleware returns an HTTP middleware function that enforces rate limiting
func (rl *RateLimiter) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		key := rl.getClientKey(r)
		limiter := rl.getLimiter(key)

		if !limiter.Allow() {
			http.Error(w, "Too Many Requests", http.StatusTooManyRequests)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// MiddlewareFunc is a convenience function that returns a middleware function
func (rl *RateLimiter) MiddlewareFunc(next http.HandlerFunc) http.Handler {
	return rl.Middleware(next)
}
