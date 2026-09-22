# ApnaSpace — Phase 13: Production Readiness & Hardening

## 1. Overview

Phase 13 establishes the **production readiness, security hardening, multi-tenant isolation verification, error resilience, and reliability layer** across the entire ApnaSpace monorepo.

Rather than introducing new product features, Phase 13 audits and hardens existing subsystems across:
- **Authentication & Authorization**: RFC 6819 refresh token reuse detection, Redis-backed brute force protection, explicit Argon2id parameters, and strict RBAC.
- **API & Server Security**: Request payload body limits (`1mb`), production CORS origin whitelist, gated Swagger documentation, and sanitized error responses with correlation IDs (`x-request-id`).
- **Complete Multi-Tenant Isolation Audit**: Verification of Prisma extension scoping across all database models, host header integrity, and cross-tenant access rejection (`404` / `403` with zero data leakage).
- **Payment & Financial Integrity**: Integer paise representation, database row-level locking (`FOR UPDATE`), duplicate webhook deduplication, and refund bounds enforcement.
- **Worker & Scheduler Reliability**: Redis connection retry strategies with exponential backoff, BullMQ job idempotency, and clean process shutdowns.
- **Frontend / PWA Hardening & SEO**: 401 redirect recovery, global React error boundary (`error.tsx`), custom branded 404 (`not-found.tsx`), dynamic robots (`robots.ts`), and sitemap (`sitemap.ts`).
- **Configuration & Secrets**: Fail-fast validation in `packages/config` preventing production deployment with placeholder secrets or development bypasses.

---

## 2. Security Hardening Performed

### 2.1 API & Server Hardening
1. **Body Parser Payload Limits**: Explicitly capped JSON and URL-encoded request bodies at `1mb` (`express.json({ limit: '1mb' })`) in `apps/api/src/main.ts` to prevent Denial of Service (DoS) attacks via oversized payloads.
2. **Production CORS Configuration**: Updated CORS to validate origins against a whitelist derived from `WEB_ORIGIN` (supporting comma-separated production domains) and localhost during development, while strictly forbidding wildcard `*` with credentials in production.
3. **Swagger Gating**: Swagger documentation at `/docs` is automatically disabled in production unless explicitly opted in via `ENABLE_SWAGGER=true`.
4. **Graceful Shutdown**: Enabled NestJS shutdown hooks (`app.enableShutdownHooks()`) ensuring HTTP servers, database pools, and Redis connections drain gracefully upon `SIGTERM` or `SIGINT`.
5. **Correlation IDs & Error Sanitization**:
   - `AllExceptionsFilter` now attaches an `x-request-id` (propagating incoming header or generating a `crypto.randomUUID()`) to both response headers and JSON bodies.
   - All HTTP 500 errors in production return a sanitized message (`"An unexpected internal error occurred. Please contact support with the request ID."`) while logging full error details and stack traces internally with the correlation ID.
   - Known Prisma errors are mapped to clean HTTP responses (`P2002` $\to$ `409 Conflict`, `P2025` $\to$ `404 Not Found`).

### 2.2 Authentication & Session Hardening
1. **Refresh Token Reuse Detection (RFC 6819)**:
   - When a refresh token is presented, `AuthService.refresh()` checks whether the token was already revoked.
   - If a revoked token is re-submitted, the system detects a potential token compromise/replay attack, immediately revokes **all active refresh tokens** for that user family, clears cookies, and logs an audit event (`REFRESH_TOKEN_REUSE_REVOCATION`).
2. **Login Brute-Force Lockout**:
   - `AuthService.login()` tracks failed attempts in Redis (`auth:failed_login:<identifier>`).
   - If 5 consecutive failed attempts occur, the account is temporarily locked for 15 minutes (`429 Too Many Requests`).
   - Successful login immediately resets the failure counter.
3. **Argon2id Hardening**:
   - Explicitly configured Argon2id parameters: `type: argon2.argon2id`, `memoryCost: 65536` (64 MB), `timeCost: 3`, `parallelism: 1`.

### 2.3 Health Check & Readiness Hardening
1. **Redis Socket Leak Fix**: `HealthService.check()` now safely disconnects temporary Redis ping clients in a `finally` block, preventing socket/connection exhaustion during frequent Kubernetes/load-balancer health polling.
2. **HTTP 503 on Dependency Outage**: `HealthController.ready()` returns HTTP 503 (`Service Unavailable`) whenever PostgreSQL or Redis is unreachable, ensuring container orchestrators do not route traffic to unready pods.

---

## 3. Multi-Tenant Isolation Guarantees

1. **Automatic Database Query Scoping**:
   - All tenant-scoped operations use `PrismaService.db`, which automatically injects `where: { tenantId }` into all Prisma read, write, update, and delete queries.
   - All 60+ domain models are registered in `TENANT_SCOPED_MODELS`.
2. **Host Header Integrity**:
   - Requests must resolve a valid, verified tenant domain via `TenantResolverService`.
   - Foreign JWTs issued for Tenant A presented against Tenant B's host are rejected with `401 Unauthorized` or `403 Forbidden`.
3. **Zero Resource Leakage**:
   - Cross-tenant queries (e.g., Tenant A requesting `/properties/:id` or `/residents/:id` belonging to Tenant B) return `404 Not Found`.
   - The API never leaks whether a private resource exists in another tenant's database.

---

## 4. Payment Integrity Guarantees

1. **No Floating-Point Money**: All financial values (rent, deposits, discounts, invoices, payments, refunds, balances) are stored and computed in integer paise.
2. **Row-Level Locking (`FOR UPDATE`)**: Invoice payment allocation executes inside serialized transactions with `FOR UPDATE` row locks, preventing race conditions and concurrent double-payments.
3. **Overpayment Defense**: The system calculates the remaining balance dynamically (`invoice.totalPaise - sum(successfulPayments)`) and rejects payments exceeding the outstanding invoice amount.
4. **Webhook Idempotency**: Webhook events are deduplicated against `providerEventId` before transaction processing; duplicate delivery returns `{ success: true, idempotent: true }` without creating duplicate payments or receipts.
5. **Refund Limits**: Refunds are strictly bounded by `payment.amountPaise - sum(existingRefunds)`.

---

## 5. KYC & Lifecycle Integrity

1. **Server-Controlled State Machine**:
   - `ResidentLifecycleStatus` transitions (`INVITED` $\to$ `OTP_VERIFIED` $\to$ `PROFILE_PENDING` $\to$ `KYC_PENDING` $\to$ `KYC_VERIFIED` $\to$ `BED_ALLOCATED` $\to$ `READY_FOR_CHECKIN` $\to$ `ACTIVE` $\to$ `CHECKOUT_REQUESTED` $\to$ `CHECKED_OUT`) cannot be set directly by client input.
2. **Privacy Guarantee**:
   - Aadhaar numbers and raw government ID numbers are never stored in the database.
   - KYC documents and attempts are tenant-scoped and accessible only to authorized property managers and the resident themselves.
3. **Bed History Preservation**:
   - When a resident checks out, bed records are freed for new allocation (`status = AVAILABLE`), but historical occupancy logs, stay records, and allocation events are permanently retained for audit and legal compliance.

---

## 6. Worker & Redis Reliability

1. **Connection Reconnection Strategy**:
   - Configured `retryStrategy: (times) => Math.min(times * 100, 3000)` on all IORedis instances in `apps/worker` to ensure automatic reconnection during Redis network glitches.
2. **Idempotent Background Jobs**:
   - Background jobs (`payment-expiry`, `invoice-overdue`, `notification-reminders`, `subscription-lifecycle`) use deterministic idempotency keys and state checks.
3. **Graceful Worker Shutdown**:
   - Registered shutdown handlers for `SIGTERM` and `SIGINT` closing all workers, schedulers, queues, and Redis connections cleanly.

---

## 7. Configuration & Environment Classification

| Variable | Classification | Description | Default / Requirement |
|---|---|---|---|
| `NODE_ENV` | Required | Runtime environment | `development` / `production` / `test` |
| `PORT` | Required | API HTTP listening port | `4000` |
| `WEB_ORIGIN` | Required | Allowed CORS origins (comma-separated in prod) | `http://localhost:3000` |
| `DATABASE_URL` | Secret / Required | PostgreSQL connection string with pool settings | Must point to production DB |
| `REDIS_URL` | Secret / Required | Redis connection string for BullMQ & cache | Must point to production Redis |
| `JWT_SECRET` | Secret / Required | 256-bit secret for signing access tokens | Must be $\ge 32$ chars, non-default in prod |
| `JWT_REFRESH_SECRET`| Secret / Required | 256-bit secret for signing refresh tokens | Must be $\ge 32$ chars, non-default in prod |
| `OTP_DEV_BYPASS` | Optional | Fixed OTP `123456` in dev | **Forbidden** in production (`NODE_ENV=production`) |
| `PAYMENT_PROVIDER` | Optional | Adapter selection (`stub`, `razorpay`, `cashfree`)| `stub` |
| `PAYMENT_WEBHOOK_SECRET` | Secret / Optional | Webhook signature verification secret | Required when real provider is configured |
| `KYC_PROVIDER` | Optional | KYC provider adapter | `stub` |
| `WHATSAPP_PROVIDER` | Optional | WhatsApp provider adapter | `stub` |
| `SMS_PROVIDER` | Optional | SMS fallback provider adapter | `stub` |
| `EMAIL_PROVIDER` | Optional | Email provider adapter | `stub` |
| `SENTRY_DSN` | Optional | Error tracking DSN | Recommended for production |
| `LOG_LEVEL` | Optional | Pino log level | `info` |

---

## 8. Production Deployment Prerequisites

1. **Infrastructure**:
   - PostgreSQL 16+ with connection pooling (e.g., PgBouncer or managed RDS/Supabase pooler).
   - Redis 7+ cluster or managed instance (AWS ElastiCache, Upstash, or Redis Enterprise).
   - Node.js 20 LTS runtime.
2. **Secrets Provisioning**:
   - Generate cryptographically secure 256-bit secrets for `JWT_SECRET` and `JWT_REFRESH_SECRET` using `openssl rand -hex 32`.
   - Never commit production `.env` files into source control.
3. **Database Migrations**:
   - Apply migrations using `pnpm --filter @apnaspace/database exec prisma migrate deploy`.
   - Run seed only for initial setup if desired (`pnpm db:seed`).
4. **Monitoring & Backups**:
   - Configure continuous PostgreSQL WAL archiving and daily automated snapshots.
   - Configure health check alerts on `/health` and `/health/ready`.
