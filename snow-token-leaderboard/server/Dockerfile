FROM node:22-alpine AS web
WORKDIR /src/web
COPY web/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
COPY web/ ./
RUN npm run build

FROM golang:1.27-alpine AS build
RUN apk add --no-cache git ca-certificates
WORKDIR /src
ENV CGO_ENABLED=0
ENV GOFLAGS=-trimpath
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=web /src/web/dist ./web/dist
RUN go build -ldflags="-s -w" -o /out/server ./cmd/server

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata \
    && mkdir -p /data
COPY --from=build /out/server /usr/local/bin/server
WORKDIR /data
EXPOSE 8080
ENV PORT=8080
ENV DB_PATH=/data/leaderboard.db
ENTRYPOINT ["/usr/local/bin/server"]
