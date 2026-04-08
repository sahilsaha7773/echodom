# EchoDom — agent instructions

This repository is a **monorepo** for session replay and telemetry: a **Go ingestion server** and a **TypeScript browser SDK**.

## Layout

| Path | Role |
|------|------|
| `apps/ingest/` | Go 1.26+ Fiber HTTP server: `/v1/ingest`, PostgreSQL, worker pool, migrations |
| `sdk/` | TypeScript SDK (`echodom` npm package), rrweb-based recording, Vitest |
| `go.work` | Go workspace; currently includes `./apps/ingest` |

## Running locally

**Ingest server** (from `apps/ingest/`):

- Copy `apps/ingest/.env.example` → `apps/ingest/.env` and set `DATABASE_URL`.
- `go run main.go` — migrations run on startup.
- Optional: `psql "$DATABASE_URL" -f scripts/seed.sql` for a test project (see `apps/ingest/README.md`).

**SDK** (from `sdk/`):

- `npm install`, `npm run build`, `npm test`.

## Conventions for changes

- Keep edits scoped to the task; match existing style and package layout in each app.
- **Go**: standard library + project deps; internal packages under `apps/ingest/internal/`.
- **TypeScript**: ESM (`"type": "module"`), build with `tsc`, tests with Vitest.
- Do not commit secrets; use `.env` locally (already gitignored where applicable).

## Cursor rules

Project-specific AI guidance lives in `.cursor/rules/` (`.mdc` files with frontmatter). Prefer those rules when they overlap with generic advice.
