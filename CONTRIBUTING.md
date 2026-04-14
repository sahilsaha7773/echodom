# Contributing to EchoDom

Thank you for your interest in EchoDom. This document is a short guide for contributors.

## Code of conduct

All participants are expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## How to report security issues

See [SECURITY.md](SECURITY.md). Do not file public issues for undisclosed vulnerabilities.

## Development setup

The repo is a monorepo:

| Area | Path | Typical commands |
|------|------|------------------|
| Ingest server | `apps/ingest/` | `go test ./...`, `go run main.go` (with `.env` from `.env.example`) |
| Browser SDK | `sdk/` | `npm install`, `npm run build`, `npm test` |
| Dashboard | `apps/dashboard/` | `npm install`, `npm run dev`, `npm run build` |

See the root [README.md](README.md) for a minimal end-to-end quickstart.

## Pull requests

- Keep changes **focused** on one concern when possible.
- Match existing style and layout in the package you touch.
- **Do not** commit secrets or local `.env` files.
- Update or add tests when behavior changes (Go: `go test`; SDK: `npm test`).
- Describe **what** changed and **why** in the PR description.

## Licensing

By contributing, you agree that your contributions will be licensed under the same terms as the project ([MIT License](LICENSE)).
