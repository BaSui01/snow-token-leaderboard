package api

import (
	"log/slog"
	"net/http"
	"strings"

	"github.com/kedou/snow-token-leaderboard/internal/store"
)

func (s *server) handleRank(w http.ResponseWriter, r *http.Request) {
	if !s.rankIP.allow(clientIP(r)) {
		writeRateLimited(w)
		return
	}
	clientID := strings.TrimSpace(r.URL.Query().Get("clientId"))
	if !validClientID(clientID) {
		writeError(w, http.StatusBadRequest, "invalid_client_id", "clientId 必须为 8-64 位 [A-Za-z0-9_-]")
		return
	}
	rng := resolveRange(r.URL.Query().Get("range"))
	if !store.IsValidRange(rng) {
		writeError(w, http.StatusBadRequest, "invalid_range", "range 必须为 today、7d、30d 或 all")
		return
	}
	view, err := s.rankPayload(r, clientID, rng, s.now())
	if err != nil {
		slog.Error("query rank failed", "error", err, "clientId", clientID)
		writeError(w, http.StatusInternalServerError, "internal_error", "服务端内部错误")
		return
	}
	writeJSON(w, http.StatusOK, view)
}
