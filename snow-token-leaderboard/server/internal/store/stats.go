package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

type DailyStat struct {
	Date                string
	UncachedInputTokens int64
	CacheReadTokens     int64
	CacheWriteTokens    int64
	OutputTokens        int64
	TotalTokens         int64
	Requests            int64
	Errors              int64
}

type GlobalStats struct {
	Days                int64
	FirstDate           string
	LastDate            string
	TotalTokens         int64
	UncachedInputTokens int64
	CacheReadTokens     int64
	CacheWriteTokens    int64
	InputTokens         int64
	OutputTokens        int64
	Requests            int64
	Errors              int64
	Users               int64
	Daily               []DailyStat
}

func (s *Store) GlobalStats(ctx context.Context, rng string, now time.Time) (GlobalStats, error) {
	window, err := ResolveWindow(rng, now)
	if err != nil {
		return GlobalStats{}, err
	}
	start, end, err := s.statsBounds(ctx, window)
	if err != nil {
		return GlobalStats{}, err
	}

	condition, args := Window{Start: start, End: end, HasStart: true}.clause()
	var stats GlobalStats
	err = s.db.QueryRowContext(ctx,
		`SELECT COALESCE(SUM(total_tokens), 0),
			COALESCE(SUM(input_tokens), 0),
			COALESCE(SUM(cache_read_tokens), 0),
			COALESCE(SUM(cache_write_tokens), 0),
			COALESCE(SUM(output_tokens), 0),
			COALESCE(SUM(requests), 0),
			COALESCE(SUM(errors), 0)
		 FROM usage_daily_models WHERE `+condition, args...,
	).Scan(
		&stats.TotalTokens, &stats.UncachedInputTokens, &stats.CacheReadTokens,
		&stats.CacheWriteTokens, &stats.OutputTokens, &stats.Requests, &stats.Errors,
	)
	if err != nil {
		return GlobalStats{}, fmt.Errorf("aggregate global stats: %w", err)
	}
	stats.InputTokens = stats.UncachedInputTokens + stats.CacheReadTokens + stats.CacheWriteTokens

	err = s.db.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM (
			SELECT client_id FROM usage_daily_models
			WHERE `+condition+`
			GROUP BY client_id
			HAVING SUM(total_tokens) > 0
		)`, args...,
	).Scan(&stats.Users)
	if err != nil {
		return GlobalStats{}, fmt.Errorf("count active users: %w", err)
	}

	rows, err := s.db.QueryContext(ctx,
		`SELECT date,
			COALESCE(SUM(input_tokens), 0),
			COALESCE(SUM(cache_read_tokens), 0),
			COALESCE(SUM(cache_write_tokens), 0),
			COALESCE(SUM(output_tokens), 0),
			COALESCE(SUM(total_tokens), 0),
			COALESCE(SUM(requests), 0),
			COALESCE(SUM(errors), 0)
		 FROM usage_daily_models
		 WHERE `+condition+`
		 GROUP BY date
		 ORDER BY date ASC`, args...,
	)
	if err != nil {
		return GlobalStats{}, fmt.Errorf("query daily stats: %w", err)
	}
	dailyByDate := make(map[string]DailyStat)
	for rows.Next() {
		var day DailyStat
		if err := rows.Scan(
			&day.Date, &day.UncachedInputTokens, &day.CacheReadTokens, &day.CacheWriteTokens,
			&day.OutputTokens, &day.TotalTokens, &day.Requests, &day.Errors,
		); err != nil {
			rows.Close()
			return GlobalStats{}, fmt.Errorf("scan daily stats: %w", err)
		}
		dailyByDate[day.Date] = day
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return GlobalStats{}, fmt.Errorf("iterate daily stats: %w", err)
	}
	rows.Close()

	dates := enumerateDates(start, end)
	stats.Daily = make([]DailyStat, 0, len(dates))
	for _, date := range dates {
		if day, ok := dailyByDate[date]; ok {
			stats.Daily = append(stats.Daily, day)
			continue
		}
		stats.Daily = append(stats.Daily, DailyStat{Date: date})
	}
	stats.FirstDate = start
	stats.LastDate = end
	stats.Days = int64(len(stats.Daily))
	return stats, nil
}

func (s *Store) statsBounds(ctx context.Context, window Window) (string, string, error) {
	if window.HasStart {
		return window.Start, window.End, nil
	}
	start := window.End
	var earliest sql.NullString
	err := s.db.QueryRowContext(ctx,
		`SELECT MIN(date) FROM usage_daily_models WHERE date <= ?`, window.End,
	).Scan(&earliest)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", "", fmt.Errorf("query earliest usage date: %w", err)
	}
	if earliest.Valid && earliest.String < start {
		start = earliest.String
	}
	floor := shiftDays(window.End, -365)
	if start < floor {
		start = floor
	}
	return start, window.End, nil
}
