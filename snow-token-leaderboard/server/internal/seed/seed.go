package seed

import (
	"context"
	"fmt"
	"log/slog"
	"math/rand"
	"time"

	"github.com/kedou/snow-token-leaderboard/internal/store"
)

const randomSeed = 20261209

var displayNames = []string{
	"星河漫步",
	"云上钓叟",
	"数据耕夫",
	"深夜敲码",
	"折光者",
	"山海拾遗",
	"竹影清香",
	"量子猫",
	"远山孤灯",
	"铁血码农",
	"白昼流星",
	"半盏清茶",
	"极客阿木",
	"深海回声",
	"北纬四十",
}

var modelNames = []string{
	"deepseek-v4.1-flash",
	"glm-5.3",
	"claude-fable-5",
	"gpt-6-astra",
	"qwen3.8-max",
	"gemini-6-pro",
	"kimi-k3",
	"doubao-4.5-pro",
}

type Result struct {
	Users   int
	Records int
}

func Run(ctx context.Context, st *store.Store, now time.Time) (Result, error) {
	random := rand.New(rand.NewSource(randomSeed))
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	result := Result{}
	for index, name := range displayNames {
		clientID := fmt.Sprintf("seed-user-%02d", index+1)
		secret := fmt.Sprintf("seed-secret-%02d-0123456789abcdef", index+1)
		weight := 1 + random.Intn(15)
		records := make([]store.Record, 0, 90)
		for offset := 29; offset >= 0; offset-- {
			date := today.AddDate(0, 0, -offset).Format(store.DateLayout)
			modelCount := 2 + random.Intn(4)
			for _, model := range pickModels(random, modelCount) {
				records = append(records, buildRecord(random, date, model, weight))
			}
		}
		err := st.Report(ctx, store.ReportInput{
			ClientID:    clientID,
			DeviceID:    fmt.Sprintf("seed-device-%02d", index+1),
			SecretHash:  store.HashSecret(secret),
			DisplayName: name,
			Records:     records,
		})
		if err != nil {
			return Result{}, fmt.Errorf("seed user %s: %w", clientID, err)
		}
		result.Users++
		result.Records += len(records)
	}
	slog.Info("seed finished", "users", result.Users, "records", result.Records)
	return result, nil
}

func pickModels(random *rand.Rand, count int) []string {
	pool := append([]string{}, modelNames...)
	random.Shuffle(len(pool), func(i int, j int) {
		pool[i], pool[j] = pool[j], pool[i]
	})
	return pool[:count]
}

func buildRecord(random *rand.Rand, date string, model string, weight int) store.Record {
	base := int64(1_500_000+random.Intn(6_000_000)) * int64(weight)
	uncached := base / 20
	cacheRead := base - uncached
	cacheWrite := int64(random.Intn(400_000))
	output := int64(80_000 + random.Intn(1_200_000))
	total := uncached + cacheRead + output
	requests := int64(40 + random.Intn(400))
	errors := int64(0)
	if random.Intn(9) == 0 {
		errors = int64(1 + random.Intn(3))
	}
	return store.Record{
		Date:             date,
		ModelName:        model,
		TotalTokens:      total,
		InputTokens:      uncached,
		OutputTokens:     output,
		CacheReadTokens:  cacheRead,
		CacheWriteTokens: cacheWrite,
		Requests:         requests,
		Errors:           errors,
	}
}
