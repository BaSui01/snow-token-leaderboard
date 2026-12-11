package seed

import (
	"context"
	"path/filepath"
	"testing"
	"time"

	"github.com/kedou/snow-token-leaderboard/internal/store"
)

func testNow() time.Time {
	return time.Date(2026, 12, 9, 18, 30, 0, 0, time.FixedZone("CST", 8*3600))
}

func TestRunIsDeterministicAndRepeatable(t *testing.T) {
	now := testNow()
	opened, err := store.Open(filepath.Join(t.TempDir(), "seed.db"), store.Options{Now: func() time.Time { return now }})
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer opened.Close()

	first, err := Run(context.Background(), opened, now)
	if err != nil {
		t.Fatalf("first seed: %v", err)
	}
	if first.Users != 15 {
		t.Fatalf("expected 15 users, got %d", first.Users)
	}
	if first.Records < 15*30*2 || first.Records > 15*30*5 {
		t.Fatalf("unexpected record count %d", first.Records)
	}

	window, err := store.ResolveWindow("30d", now)
	if err != nil {
		t.Fatalf("resolve window: %v", err)
	}
	page, err := opened.Leaderboard(context.Background(), store.LeaderboardQuery{
		Window:   window,
		Sort:     store.SortTotalTokens,
		Page:     1,
		PageSize: 50,
	})
	if err != nil {
		t.Fatalf("leaderboard: %v", err)
	}
	if page.TotalUsers != 15 || len(page.Items) != 15 {
		t.Fatalf("expected 15 ranked users, got %d", page.TotalUsers)
	}
	if page.Items[0].ClientID != "seed-user-01" && page.Items[0].TotalTokens <= 0 {
		t.Fatalf("unexpected leading row %+v", page.Items[0])
	}

	before, err := opened.GlobalStats(context.Background(), "30d", now)
	if err != nil {
		t.Fatalf("stats before reseed: %v", err)
	}
	if before.TotalTokens <= 0 || before.Users != 15 {
		t.Fatalf("unexpected seeded stats %+v", before)
	}

	second, err := Run(context.Background(), opened, now)
	if err != nil {
		t.Fatalf("second seed: %v", err)
	}
	if second.Users != 15 || second.Records != first.Records {
		t.Fatalf("reseed should not add users or rows, got %+v vs %+v", second, first)
	}

	after, err := opened.GlobalStats(context.Background(), "30d", now)
	if err != nil {
		t.Fatalf("stats after reseed: %v", err)
	}
	if after.TotalTokens != before.TotalTokens {
		t.Fatalf("reseed must be idempotent: %d -> %d", before.TotalTokens, after.TotalTokens)
	}
	if after.Requests != before.Requests || after.Errors != before.Errors {
		t.Fatalf("reseed changed counters: %+v -> %+v", before, after)
	}

	rank, err := opened.Rank(context.Background(), "seed-user-01", window)
	if err != nil {
		t.Fatalf("rank seeded user: %v", err)
	}
	if rank.TotalUsers != 15 || rank.Rank < 1 || rank.Rank > 15 || rank.MyTokens <= 0 {
		t.Fatalf("unexpected seeded rank %+v", rank)
	}
}

func TestRunRejectsWrongSecretAfterSeeding(t *testing.T) {
	now := testNow()
	opened, err := store.Open(filepath.Join(t.TempDir(), "seed.db"), store.Options{Now: func() time.Time { return now }})
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer opened.Close()
	if _, err := Run(context.Background(), opened, now); err != nil {
		t.Fatalf("seed: %v", err)
	}
	err = opened.Report(context.Background(), store.ReportInput{
		ClientID:    "seed-user-01",
		SecretHash:  store.HashSecret("not-the-seeded-secret"),
		DisplayName: "冒名",
	})
	if err != store.ErrInvalidSecret {
		t.Fatalf("expected ErrInvalidSecret, got %v", err)
	}
}
