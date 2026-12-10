# Phase P3 — Scale, quality, observability

## E2E

- Playwright smoke: `apps/web/e2e/smoke.spec.ts` (home + health).
- Run: `pnpm --filter web exec playwright test` (install browsers once via `playwright install`).

## Load

- k6 script: `scripts/load/api-health.js` — hammers `/health` for soak/smoke load tests.

## Observability

- Optional Sentry: set `SENTRY_DSN`; API loads `@sentry/node` in `main.ts` when present.
- Readiness: `/health/ready` includes Postgres, Redis, and BullMQ `notifications` queue depth (degraded when waiting &gt; 5000).