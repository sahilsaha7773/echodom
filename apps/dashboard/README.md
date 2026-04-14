# EchoDom dashboard

Web UI for **projects**, **sessions**, **rrweb replay**, and session telemetry (errors, performance). It talks to the EchoDom **ingest** HTTP API (dashboard routes), not directly to Postgres.

## Prerequisites

- A running [ingest server](../ingest/) with Postgres and (for local dev) optional seed data
- Node.js 20+

## Configuration

Copy `.env.example` to `.env` in this directory:

| Variable | Description |
|----------|-------------|
| `PUBLIC_API_URL` | Base URL of the ingest server (for example `http://localhost:8080`). |
| `PUBLIC_DASHBOARD_API_KEY` | Optional. Bearer token if ingest requires it for dashboard API routes. |

## Commands

```bash
npm install
npm run dev      # dev server (default port per Rsbuild, often http://localhost:3000)
npm run build
npm run preview  # preview production build locally
```

## Related docs

- [Ingest server API and setup](../ingest/README.md)
- [Monorepo overview](../../README.md)
