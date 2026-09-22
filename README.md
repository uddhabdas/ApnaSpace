# ApnaSpace

Multi-tenant PG / hostel / co-living management SaaS.

Product logic is tenant-agnostic. Demo seed uses synthetic Demo PG Alpha/Beta only.

## Stack

- Next.js (App Router) PWA — `apps/web`
- NestJS REST API — `apps/api`
- NestJS BullMQ worker — `apps/worker`
- PostgreSQL + Prisma — `packages/database`
- Redis

## Local development

```bash
cp .env.example .env
docker compose -f infra/docker-compose.yml up -d
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000
- Swagger: http://localhost:4000/docs

Demo staff (generic seed only): `owner@demo-a.example` / `Password123!`

Use `Host: demo-a.localhost` against the API so tenant context resolves server-side.

Real PG customers are **not** hard-coded. They will be created later by `PLATFORM_SUPER_ADMIN`.

## Phases

Phase 1: monorepo / tooling / health  
Phase 2: schema / seed  
Phase 3: auth / RBAC / tenant isolation  
Phase 4: property / building / floor / room / bed / occupancy  
Phase 5: resident invite / OTP / profile / bed allocation  
Phase 6: resident KYC (stub provider) / consent / verification gate  
Phase 7: rent plans, agreement terms, deposits  
Phase 8: invoices (draft/issue/cancel), manual & stub payments, receipts, PAYMENT_PENDING → READY_FOR_CHECKIN bridge  
Phase 9: check-in, checkout request lifecycle, final settlement, permanent bed occupancy history, occupancy dashboard with checkout-pending + allocated counters (see `docs/PHASE9.md`)  
Phase 10: multi-channel notification engine (WhatsApp-first, SMS fallback, Email), 21+ notification templates, automated rent & checkout reminder sweeps, tenant channel controls (see `docs/PHASE10.md`)  
Phase 11: platform super admin, tenant management, platform analytics (10 KPI cards, bed analytics, property hierarchy), public PG discovery & marketplace, branded PG websites, GIS location search, open-redirect defense (see `docs/PHASE11.md`)  
Phase 12: B2B SaaS subscriptions, database-driven plans & feature entitlements, trial state machines, automated lifecycle workers, commercial invoicing (APN-SUB-*), atomic payment verification (APN-PAY-*), promotions/coupons, owner billing portal, and Super Admin revenue telemetry (see `docs/PHASE12.md`)  
Phase 13: production readiness & hardening — security headers, safe error responses with Request IDs, Prisma error sanitization, health/readiness probe connection pooling, RFC 6819 refresh token reuse revocation, Redis login brute-force rate limiting, Argon2id tuning, tenant isolation verification, production secret validation, Redis/BullMQ retry resiliency, Next.js error boundaries, branded 404, robots.txt, dynamic sitemap, and security integration tests (see `docs/PHASE13.md`)
