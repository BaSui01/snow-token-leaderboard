package api

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"

	"github.com/kedou/snow-token-leaderboard/internal/store"
)

type retireRequest struct {
	ClientID     string `json:"clientId"`
	ClientSecret string `json:"clientSecret"`
	DeviceID     string `json:"deviceId"`
}

func (s *server) handleRetire(w http.ResponseWriter, r *http.Request) {
	if !s.reportIP.allow(clientIP(r)) {
		writeRateLimited(w)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 16<<10)
	decoder := json.NewDecoder(r.Body)
	var payload retireRequest
	if err := decoder.Decode(&payload); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusRequestEntityTooLarge, "payload_too_large", "请求体超过 16 KiB 上限")
			return
		}
		writeError(w, http.StatusBadRequest, "invalid_request", "请求体不是合法的 JSON")
		return
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(w, http.StatusBadRequest, "invalid_request", "请求体包含多余内容")
		return
	}

	if !validClientID(payload.ClientID) {
		writeError(w, http.StatusBadRequest, "invalid_client_id", "clientId 必须为 8-64 位 [A-Za-z0-9_-]")
		return
	}
	if !validClientSecret(payload.ClientSecret) {
		writeError(w, http.StatusBadRequest, "invalid_client_secret", "clientSecret 必须为 16-128 位可见 ASCII 字符")
		return
	}
	deviceID, ok := normalizeDeviceID(payload.DeviceID)
	if !ok {
		writeError(w, http.StatusBadRequest, "invalid_device_id", "deviceId 必须为 8-64 位 [A-Za-z0-9_-]")
		return
	}
	if !s.reportClient.allow(payload.ClientID) {
		writeRateLimited(w)
		return
	}

	err := s.store.Retire(r.Context(), store.RetireInput{
		ClientID:   payload.ClientID,
		DeviceID:   deviceID,
		SecretHash: store.HashSecret(payload.ClientSecret),
	})
	if errors.Is(err, store.ErrInvalidSecret) {
		writeError(w, http.StatusForbidden, "invalid_secret", "clientSecret 与已注册身份不匹配")
		return
	}
	if err != nil {
		slog.Error("retire device failed", "error", err, "clientId", payload.ClientID)
		writeError(w, http.StatusInternalServerError, "internal_error", "服务端内部错误")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}
