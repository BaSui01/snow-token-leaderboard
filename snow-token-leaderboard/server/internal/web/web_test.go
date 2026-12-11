package web

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func newHandler(t *testing.T) http.Handler {
	t.Helper()
	handler, err := New()
	if err != nil {
		t.Fatalf("build web handler: %v", err)
	}
	return handler
}

func TestServesIndexAndSPAFallback(t *testing.T) {
	handler := newHandler(t)
	cases := []struct {
		path string
	}{
		{"/"},
		{"/index.html"},
		{"/leaderboard"},
		{"/assets/app.js"},
	}
	for _, tc := range cases {
		recorder := httptest.NewRecorder()
		request := httptest.NewRequest(http.MethodGet, tc.path, nil)
		handler.ServeHTTP(recorder, request)
		if recorder.Code != http.StatusOK {
			t.Fatalf("path %s: expected 200, got %d", tc.path, recorder.Code)
		}
		if contentType := recorder.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/html") {
			t.Fatalf("path %s: unexpected content type %q", tc.path, contentType)
		}
		if !strings.Contains(recorder.Body.String(), "<html") {
			t.Fatalf("path %s: expected html body", tc.path)
		}
	}
}

func TestHeadAndMethodRejection(t *testing.T) {
	handler := newHandler(t)
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodHead, "/", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("expected 200 for HEAD, got %d", recorder.Code)
	}
	if recorder.Body.Len() != 0 {
		t.Fatalf("HEAD must not write a body")
	}

	recorder = httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodPost, "/", nil))
	if recorder.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405 for POST, got %d", recorder.Code)
	}
	if allow := recorder.Header().Get("Allow"); allow != "GET, HEAD" {
		t.Fatalf("unexpected Allow header %q", allow)
	}
}

func TestIndexCannotEscapeRoot(t *testing.T) {
	handler := newHandler(t)
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/../secret.txt", nil)
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("expected fallback 200, got %d", recorder.Code)
	}
	body, err := io.ReadAll(recorder.Body)
	if err != nil {
		t.Fatalf("read body: %v", err)
	}
	if !strings.Contains(string(body), "<html") {
		t.Fatalf("expected index fallback")
	}
}
