# EchoDom Ingestion Server

High-throughput telemetry ingestion server that receives batched JSON payloads from the EchoDom SDK, validates them, and persists sessions and events into PostgreSQL via an async worker pool.

## Architecture

```
Browser SDK ──POST /v1/ingest──▸ Fiber handler
                                   │ validate + auth + rate-limit
                                   ▼
                              Go channel (in-memory queue)
                                   │
                              Worker pool (N goroutines)
                                   │ batch + flush on size/interval
                                   ▼
                              PostgreSQL (bulk INSERT, ON CONFLICT DO NOTHING)
```

## Prerequisites

- Go 1.21+
- PostgreSQL 14+

## Setup (Docker)

From the repo root:

```bash
docker compose up --build
```

- Ingest: `http://localhost:8080` (health at `/health`)
- Dashboard dev server: `http://localhost:3000`

### Database URL inside Compose

When running in Docker Compose, `DATABASE_URL` should use the service hostname `postgres`:

`postgres://echodom:echodom@postgres:5432/echodom?sslmode=disable`

### Seed a test project (manual)

```bash
docker compose exec -T postgres psql -U echodom -d echodom -f /dev/stdin < apps/ingest/scripts/seed.sql
```

## Setup

```bash
# 1. Copy env and configure your database URL
cp .env.example .env
# edit .env with your DATABASE_URL

# 2. Start the server (runs migrations automatically)
go run main.go

# 3. Seed a test project
psql "$DATABASE_URL" -f scripts/seed.sql
```

The seed creates a project with ID `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` and a wildcard origin allow-list.

## API

### `GET /health`

Returns `200 OK`.

### `POST /v1/ingest`

Accepts the SDK's `BatchPayload`:

```json
{
  "batchId": "uuid",
  "projectId": "uuid",
  "sessionId": "uuid",
  "events": [
    {
      "eventId": "uuid",
      "timestamp": 1713043200000,
      "type": "DOM_SNAPSHOT",
      "data": { }
    }
  ]
}
```

| Status | Meaning |
|--------|---------|
| `202`  | Accepted and enqueued |
| `400`  | Malformed JSON or missing required fields |
| `403`  | Unknown project or origin not allowed |
| `429`  | Rate limited, queue full, or DB overloaded |

### `GET /metrics`

Returns JSON counters: accepted, bad_request, forbidden, rate_limited, queue_full, db_overloaded, events_enqueued, queue_depth.

## Configuration

All settings are read from environment variables (see `.env.example`):

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8080` | Server listen port |
| `DATABASE_URL` | `postgres://localhost:5432/echodom?sslmode=disable` | Postgres connection string |
| `MAX_BODY_BYTES` | `1048576` | Max request body size (1 MB) |
| `INGEST_QUEUE_SIZE` | `10000` | In-memory queue capacity |
| `WORKER_COUNT` | `4` | Background worker goroutines |
| `BATCH_MAX_EVENTS` | `500` | Flush when batch reaches this many events |
| `BATCH_FLUSH_INTERVAL_MS` | `200` | Flush interval in milliseconds |
| `RATE_LIMIT_RPS` | `100` | Requests per second per project |
| `RATE_LIMIT_BURST` | `200` | Burst allowance per project |

## Database

Migrations are embedded and run automatically on startup via [goose](https://github.com/pressly/goose). Schema:

- **projects** — id, name, allowed_origins
- **sessions** — id, project_id, browser_info (JSONB), created_at, updated_at
- **events** — event_id (PK, idempotency key), project_id, session_id, timestamp, event_type, payload (JSONB)

Indexes on `(session_id, timestamp)` and `(project_id, timestamp)` for efficient playback queries.

## Project Structure

```
apps/ingest/
├── main.go                      Entrypoint and wiring
├── migrations/                  Goose SQL migrations
├── scripts/seed.sql             Dev seed data
├── .env.example                 Config template
└── internal/
    ├── config/                  Env-based configuration
    ├── db/                      pgxpool creation
    ├── project/                 Project store + model
    ├── session/                 Session store
    ├── event/                   Event store + model
    ├── ingest/                  HTTP handler + request model
    ├── auth/                    Cached project lookup + origin check
    ├── ratelimit/               Per-project token bucket
    ├── worker/                  Async queue, batching, backoff
    └── metrics/                 Atomic counters
```
