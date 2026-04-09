package config

import (
	"os"
	"strconv"
	"time"
)

type Config struct {
	Port               string
	DatabaseURL        string
	MaxBodyBytes       int
	IngestQueueSize    int
	WorkerCount        int
	BatchMaxEvents     int
	BatchFlushInterval time.Duration
	RateLimitRPS       float64
	RateLimitBurst     int
	DashboardAPIKey    string
}

func Load() Config {
	return Config{
		Port:               envOrDefault("PORT", "8080"),
		DatabaseURL:        envOrDefault("DATABASE_URL", "postgres://localhost:5432/echodom?sslmode=disable"),
		MaxBodyBytes:       envIntOrDefault("MAX_BODY_BYTES", 1_048_576),
		IngestQueueSize:    envIntOrDefault("INGEST_QUEUE_SIZE", 10_000),
		WorkerCount:        envIntOrDefault("WORKER_COUNT", 4),
		BatchMaxEvents:     envIntOrDefault("BATCH_MAX_EVENTS", 500),
		BatchFlushInterval: time.Duration(envIntOrDefault("BATCH_FLUSH_INTERVAL_MS", 200)) * time.Millisecond,
		RateLimitRPS:       envFloatOrDefault("RATE_LIMIT_RPS", 100),
		RateLimitBurst:     envIntOrDefault("RATE_LIMIT_BURST", 200),
		DashboardAPIKey:    os.Getenv("DASHBOARD_API_KEY"),
	}
}

func envOrDefault(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func envIntOrDefault(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if i, err := strconv.Atoi(v); err == nil {
			return i
		}
	}
	return fallback
}

func envFloatOrDefault(key string, fallback float64) float64 {
	if v := os.Getenv(key); v != "" {
		if f, err := strconv.ParseFloat(v, 64); err == nil {
			return f
		}
	}
	return fallback
}
