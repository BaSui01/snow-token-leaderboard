package config

import (
	"log/slog"
	"strings"
	"time"
)

type Config struct {
	Port           string
	Addr           string
	DBPath         string
	PublicURL      string
	AllowedOrigins []string
	Location       *time.Location
}

func Load(getenv func(string) string) Config {
	location := resolveLocation(getenv("TZ"))
	port := strings.TrimSpace(getenv("PORT"))
	if port == "" {
		port = "8080"
	}
	return Config{
		Port:           port,
		Addr:           ":" + port,
		DBPath:         valueOrDefault(getenv("DB_PATH"), "./data/leaderboard.db"),
		PublicURL:      strings.TrimSuffix(strings.TrimSpace(getenv("PUBLIC_URL")), "/"),
		AllowedOrigins: ParseOrigins(getenv("ALLOWED_ORIGINS")),
		Location:       location,
	}
}

func (c Config) WithAddr(addr string) Config {
	trimmed := strings.TrimSpace(addr)
	if trimmed == "" {
		return c
	}
	c.Addr = trimmed
	return c
}

func (c Config) Now() time.Time {
	return time.Now().In(c.Location)
}

func ParseOrigins(raw string) []string {
	parts := strings.Split(raw, ",")
	origins := make([]string, 0, len(parts))
	for _, part := range parts {
		trimmed := strings.TrimSpace(part)
		if trimmed != "" {
			origins = append(origins, trimmed)
		}
	}
	if len(origins) == 0 {
		return []string{"*"}
	}
	return origins
}

func resolveLocation(name string) *time.Location {
	trimmed := strings.TrimSpace(name)
	if trimmed == "" {
		return time.Local
	}
	location, err := time.LoadLocation(trimmed)
	if err != nil {
		slog.Warn("invalid TZ value, fallback to system local time", "tz", trimmed, "error", err)
		return time.Local
	}
	return location
}

func valueOrDefault(value string, fallback string) string {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" {
		return fallback
	}
	return trimmed
}
