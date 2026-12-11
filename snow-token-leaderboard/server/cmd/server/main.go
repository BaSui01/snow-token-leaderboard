package main

import (
	"context"
	"errors"
	"flag"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
	_ "time/tzdata"

	"github.com/kedou/snow-token-leaderboard/internal/api"
	"github.com/kedou/snow-token-leaderboard/internal/config"
	"github.com/kedou/snow-token-leaderboard/internal/seed"
	"github.com/kedou/snow-token-leaderboard/internal/store"
	"github.com/kedou/snow-token-leaderboard/internal/web"
)

func main() {
	seedFlag := flag.Bool("seed", false, "write demo users and usage data before serving")
	addrFlag := flag.String("addr", "", "listen address, overrides PORT")
	flag.Parse()

	logger := slog.New(slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	cfg := config.Load(os.Getenv).WithAddr(*addrFlag)
	if err := run(cfg, *seedFlag, logger); err != nil {
		logger.Error("server stopped with error", "error", err)
		os.Exit(1)
	}
}

func run(cfg config.Config, doSeed bool, logger *slog.Logger) error {
	st, err := store.Open(cfg.DBPath, store.Options{Now: cfg.Now})
	if err != nil {
		return err
	}
	defer st.Close()
	logger.Info("database ready", "path", cfg.DBPath)

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	if doSeed {
		result, err := seed.Run(ctx, st, cfg.Now())
		if err != nil {
			return err
		}
		logger.Info("seed data written", "users", result.Users, "records", result.Records)
	}

	static, err := web.New()
	if err != nil {
		return err
	}

	handler := api.NewRouter(api.Options{
		Store:          st,
		Now:            cfg.Now,
		AllowedOrigins: cfg.AllowedOrigins,
		PublicURL:      cfg.PublicURL,
		Static:         static,
	})

	server := &http.Server{
		Addr:              cfg.Addr,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      60 * time.Second,
		IdleTimeout:       120 * time.Second,
	}

	shutdownSignal := make(chan os.Signal, 1)
	signal.Notify(shutdownSignal, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(shutdownSignal)

	serverError := make(chan error, 1)
	go func() {
		logger.Info("http server listening",
			"addr", cfg.Addr,
			"db", cfg.DBPath,
			"publicUrl", cfg.PublicURL,
			"timezone", cfg.Location.String(),
			"allowedOrigins", cfg.AllowedOrigins,
		)
		err := server.ListenAndServe()
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			serverError <- err
			return
		}
		serverError <- nil
	}()

	select {
	case err := <-serverError:
		return err
	case sig := <-shutdownSignal:
		logger.Info("shutdown signal received", "signal", sig.String())
	}

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		return err
	}
	logger.Info("http server stopped")
	return nil
}
