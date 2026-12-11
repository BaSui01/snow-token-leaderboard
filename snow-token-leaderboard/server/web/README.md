# Snow Token 排行榜 Web

Snow App「Token 用量排行榜」的 Web 前端。React 18 + TypeScript + Vite + TailwindCSS + ECharts，构建产物 `dist/` 由 Go 服务端 `embed.FS` 内嵌。

## 开发

```powershell
npm install
npm run mock
$env:VITE_API_BASE="http://127.0.0.1:18081"
npm run dev -- --port 18082
```

浏览器打开 `http://localhost:18082/?me=<clientId>` 可高亮本人。

## 脚本

- `npm run dev`：Vite 开发服务器
- `npm run build`：类型检查并构建到 `dist/`
- `npm run typecheck`：`tsc --noEmit`
- `npm run preview`：预览构建产物
- `npm run mock`：本地 mock API，监听 `127.0.0.1:18081`

## API

同源请求前缀 `/api/v1`，设置 `VITE_API_BASE` 可指向独立服务端（默认空，即同源）。

- `GET /api/v1/stats/global?range=7d`
- `GET /api/v1/stats/models?range=7d`
- `GET /api/v1/leaderboard?range=7d&sortBy=total_tokens&search=&page=1&pageSize=20`
- `GET /api/v1/usage/rank?clientId=...&range=7d`
- `POST /api/v1/usage/report`

字段与统计口径以 `docs/CONTRACT.md` 为准。

## 主题

`light` / `dark` / `system` 三态，记忆键 `snow.token-leaderboard.theme.v1`，默认跟随系统。
