package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
)

type Neighbor struct {
	DisplayName string
	Tokens      int64
}

type RankResult struct {
	Rank       int64
	TotalUsers int64
	MyTokens   int64
	Prev       *Neighbor
	Next       *Neighbor
}

func (s *Store) Rank(ctx context.Context, clientID string, window Window) (RankResult, error) {
	condition, args := window.clause()
	query := `WITH agg AS (
		SELECT client_id, SUM(total_tokens) AS total_tokens
		FROM usage_daily_models
		WHERE ` + condition + `
		GROUP BY client_id
		HAVING SUM(total_tokens) > 0
	),
	joined AS (
		SELECT a.client_id AS client_id,
			a.total_tokens AS total_tokens,
			u.display_name AS display_name
		FROM agg a
		JOIN users u ON u.client_id = a.client_id
	),
	ranked AS (
		SELECT client_id, total_tokens,
			ROW_NUMBER() OVER (ORDER BY total_tokens DESC, display_name ASC, client_id ASC) AS rn,
			COUNT(*) OVER () AS total_users,
			LAG(display_name) OVER (ORDER BY total_tokens DESC, display_name ASC, client_id ASC) AS prev_name,
			LAG(total_tokens) OVER (ORDER BY total_tokens DESC, display_name ASC, client_id ASC) AS prev_tokens,
			LEAD(display_name) OVER (ORDER BY total_tokens DESC, display_name ASC, client_id ASC) AS next_name,
			LEAD(total_tokens) OVER (ORDER BY total_tokens DESC, display_name ASC, client_id ASC) AS next_tokens
		FROM joined
	)
	SELECT rn, total_tokens, total_users, prev_name, prev_tokens, next_name, next_tokens
	FROM ranked
	WHERE client_id = ?`

	var result RankResult
	var prevName, nextName sql.NullString
	var prevTokens, nextTokens sql.NullInt64
	err := s.db.QueryRowContext(ctx, query, append(args, clientID)...).Scan(
		&result.Rank, &result.MyTokens, &result.TotalUsers,
		&prevName, &prevTokens, &nextName, &nextTokens,
	)
	if errors.Is(err, sql.ErrNoRows) {
		total, countErr := s.countRankedUsers(ctx, window)
		if countErr != nil {
			return RankResult{}, countErr
		}
		return RankResult{Rank: total + 1, TotalUsers: total}, nil
	}
	if err != nil {
		return RankResult{}, fmt.Errorf("query rank: %w", err)
	}
	if prevName.Valid {
		result.Prev = &Neighbor{DisplayName: prevName.String, Tokens: prevTokens.Int64}
	}
	if nextName.Valid {
		result.Next = &Neighbor{DisplayName: nextName.String, Tokens: nextTokens.Int64}
	}
	return result, nil
}

func (s *Store) countRankedUsers(ctx context.Context, window Window) (int64, error) {
	condition, args := window.clause()
	query := `SELECT COUNT(*) FROM (
		SELECT client_id FROM usage_daily_models
		WHERE ` + condition + `
		GROUP BY client_id
		HAVING SUM(total_tokens) > 0
	)`
	var total int64
	if err := s.db.QueryRowContext(ctx, query, args...).Scan(&total); err != nil {
		return 0, fmt.Errorf("count ranked users: %w", err)
	}
	return total, nil
}
