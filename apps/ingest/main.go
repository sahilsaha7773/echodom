package main

import (
	"context"
	"database/sql"
	"embed"
	"log"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"

	"github.com/sahilsaha7773/echodom/apps/ingest/internal/auth"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/config"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/dashboard"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/db"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/event"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/ingest"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/metrics"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/project"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/ratelimit"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/session"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/worker"
)

//go:embed migrations/*.sql
var embedMigrations embed.FS

func main() {
	cfg := config.Load()

	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	})))

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	// Database
	pool, err := db.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database connection failed: %v", err)
	}
	defer pool.Close()

	if err := runMigrations(cfg.DatabaseURL); err != nil {
		log.Fatalf("migrations failed: %v", err)
	}
	slog.Info("database connected, migrations applied")

	// Stores
	projectStore := project.NewStore(pool)
	sessionStore := session.NewStore(pool)
	eventStore := event.NewStore(pool)

	// Services
	authSvc := auth.NewService(projectStore)
	limiter := ratelimit.New(cfg.RateLimitRPS, cfg.RateLimitBurst)
	workerPool := worker.NewPool(sessionStore, eventStore, cfg.IngestQueueSize, cfg.WorkerCount, cfg.BatchMaxEvents, cfg.BatchFlushInterval)
	workerPool.Start(ctx)

	// Fiber app
	app := fiber.New(fiber.Config{
		AppName:   "EchoDOM Ingestion Server",
		BodyLimit: cfg.MaxBodyBytes,
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(func(c fiber.Ctx) error {
		origin := c.Get("Origin")
		if origin == "" {
			origin = "*"
		}
		c.Set("Access-Control-Allow-Origin", origin)
		c.Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		c.Set("Access-Control-Allow-Headers", "Content-Type, Origin, Accept, Authorization")
		c.Set("Access-Control-Allow-Credentials", "true")
		c.Set("Access-Control-Max-Age", "86400")
		if c.Method() == "OPTIONS" {
			return c.SendStatus(fiber.StatusNoContent)
		}
		return c.Next()
	})

	app.Get("/health", func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusOK)
	})

	app.Get("/metrics", func(c fiber.Ctx) error {
		m := metrics.Global
		return c.JSON(fiber.Map{
			"accepted":        m.Accepted.Load(),
			"bad_request":     m.BadRequest.Load(),
			"forbidden":       m.Forbidden.Load(),
			"rate_limited":    m.RateLimited.Load(),
			"queue_full":      m.QueueFull.Load(),
			"db_overloaded":   m.DBOverloaded.Load(),
			"events_enqueued": m.EventsEnqueued.Load(),
			"queue_depth":     workerPool.QueueLen(),
		})
	})

	ingestHandler := ingest.NewHandler(authSvc, limiter, workerPool)
	v1 := app.Group("/v1")
	v1.Post("/ingest", ingestHandler.Handle)

	dashHandler := dashboard.NewHandler(projectStore, sessionStore, eventStore, cfg.DashboardAPIKey)
	dash := v1.Group("/dashboard", dashHandler.AuthMiddleware)
	// RouteChain registers GET and POST on the same path (avoids 405 when only one method was bound).
	dash.RouteChain("/projects").Get(dashHandler.ListProjects).Post(dashHandler.CreateProject)
	dash.Get("/projects/:projectId/sessions", dashHandler.ListSessions)
	dash.Get("/sessions/:sessionId/events", dashHandler.ListEvents)

	go func() {
		<-ctx.Done()
		slog.Info("shutting down")
		workerPool.Stop()
		_ = app.Shutdown()
	}()

	slog.Info("server starting", "port", cfg.Port)
	if err := app.Listen(":" + cfg.Port); err != nil {
		log.Fatalf("server error: %v", err)
	}
}

func runMigrations(databaseURL string) error {
	sqlDB, err := sql.Open("pgx", databaseURL)
	if err != nil {
		return err
	}
	defer sqlDB.Close()

	goose.SetBaseFS(embedMigrations)
	return goose.Up(sqlDB, "migrations")
}
