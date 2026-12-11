package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/kedou/snow-token-leaderboard/internal/store"
)

func TestModelStatsAndUserModels(t *testing.T) {
	now := time.Date(2026, 12, 11, 10, 0, 0, 0, time.Local)
	st, err := store.Open(filepath.Join(t.TempDir(), "test.db"), store.Options{Now: func() time.Time { return now }})
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	t.Cleanup(func() { _ = st.Close() })

	router := NewRouter(Options{Store: st, Now: func() time.Time { return now }})

	reportPayload := `{
		"clientId": "client_alpha_01",
		"clientSecret": "secret_alpha_0123456789",
		"displayName": "Alpha",
		"range": "7d",
		"records": [
			{
				"date": "2026-12-10",
				"modelName": "xxx/deepseek-v4.1",
				"totalTokens": 1000,
				"inputTokens": 400,
				"cacheReadTokens": 400,
				"cacheWriteTokens": 50,
				"outputTokens": 150,
				"requests": 10,
				"errors": 1
			},
			{
				"date": "2026-12-11",
				"modelName": "claude-sonnet-4.5",
				"totalTokens": 500,
				"inputTokens": 200,
				"cacheReadTokens": 200,
				"cacheWriteTokens": 0,
				"outputTokens": 100,
				"requests": 5,
				"errors": 0
			}
		]
	}`

	req := httptest.NewRequest(http.MethodPost, "/api/v1/usage/report", strings.NewReader(reportPayload))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("report status = %d, body = %s", rec.Code, rec.Body.String())
	}

	reqModels := httptest.NewRequest(http.MethodGet, "/api/v1/stats/models?range=7d", nil)
	recModels := httptest.NewRecorder()
	router.ServeHTTP(recModels, reqModels)
	if recModels.Code != http.StatusOK {
		t.Fatalf("stats/models status = %d, body = %s", recModels.Code, recModels.Body.String())
	}
	var globalModels modelStatsResponse
	if err := json.Unmarshal(recModels.Body.Bytes(), &globalModels); err != nil {
		t.Fatalf("decode global models: %v", err)
	}
	if globalModels.TotalTokens != 1500 || len(globalModels.Items) != 2 {
		t.Fatalf("unexpected globalModels: %+v", globalModels)
	}
	if globalModels.Items[0].ModelName != "xxx/deepseek-v4.1" || globalModels.Items[0].ActiveDays != 1 {
		t.Fatalf("unexpected first model: %+v", globalModels.Items[0])
	}

	reqUserModels := httptest.NewRequest(http.MethodGet, "/api/v1/users/client_alpha_01/models?range=7d", nil)
	recUserModels := httptest.NewRecorder()
	router.ServeHTTP(recUserModels, reqUserModels)
	if recUserModels.Code != http.StatusOK {
		t.Fatalf("users/{clientId}/models status = %d, body = %s", recUserModels.Code, recUserModels.Body.String())
	}
	var userModels userModelsResponse
	if err := json.Unmarshal(recUserModels.Body.Bytes(), &userModels); err != nil {
		t.Fatalf("decode user models: %v", err)
	}
	if userModels.ClientID != "client_alpha_01" || userModels.TotalTokens != 1500 || len(userModels.Items) != 2 {
		t.Fatalf("unexpected userModels: %+v", userModels)
	}
}
