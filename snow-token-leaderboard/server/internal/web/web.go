package web

import (
	"bytes"
	"io/fs"
	"net/http"
	"path"
	"strings"
	"time"

	assets "github.com/kedou/snow-token-leaderboard"
)

type handler struct {
	root  fs.FS
	index []byte
}

var fallbackIndex = []byte(`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Snow Token 排行榜</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f7f8f9;color:#1f2328;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
main{max-width:560px;padding:32px;background:#fff;border:1px solid #e5e7eb;border-radius:12px}
h1{font-size:20px;margin:0 0 12px}
p{line-height:1.7;margin:8px 0;color:#4b5563}
code{background:#f3f4f6;border-radius:4px;padding:2px 6px;font-size:13px}
</style>
</head>
<body>
<main>
<h1>前端资源尚未构建</h1>
<p>服务端已经运行，但没有找到内嵌的排行榜页面。请在 <code>server/web</code> 目录执行 <code>npm install</code> 与 <code>npm run build</code>，然后重新构建并启动服务端。</p>
<p>Docker 部署会自动完成这一步。</p>
</main>
</body>
</html>`)

func New() (http.Handler, error) {
	root, err := fs.Sub(assets.Dist, "web/dist")
	if err != nil {
		return nil, err
	}
	index, err := fs.ReadFile(root, "index.html")
	if err != nil {
		index = fallbackIndex
	}
	return &handler{root: root, index: index}, nil
}

func (h *handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	name := strings.TrimPrefix(path.Clean(r.URL.Path), "/")
	if name == "" || name == "." || strings.HasPrefix(name, "..") {
		h.serveIndex(w, r)
		return
	}
	content, err := fs.ReadFile(h.root, name)
	if err != nil {
		h.serveIndex(w, r)
		return
	}
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(content))
}

func (h *handler) serveIndex(w http.ResponseWriter, r *http.Request) {
	http.ServeContent(w, r, "index.html", time.Time{}, bytes.NewReader(h.index))
}
