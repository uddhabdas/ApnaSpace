# Phase changelog

## Phase 1 — Monorepo and tooling

pnpm + Turborepo workspace, Next.js / NestJS / worker shells, docker-compose (Postgres + Redis), env validation, GitHub Actions CI, health endpoints.

## Phase 2 — Schema and seed

Prisma shared-schema multi-tenant models, initial migration with allocation uniqueness, synthetic seed for AS Grand Men's PG plus Tenant B.

## Phase 6 — Resident KYC & verification

Stub KYC provider, consent, attempt history on `ResidentKyc`, lifecycle `KYC_PENDING` → `KYC_VERIFIED` before allocate when mandatory. No full Aadhaar storage. No real vendor.

## Phase 9 — Check-in, Checkout & Stay Operations (stay-ops + occupancy + bed history)

Domain flow: RESIDENT → READY_FOR_CHECKIN → (manager check-in via `StayOpsService`) → ACTIVE → resident checkout request (REQUESTED/APPROVED/REJECTED) → (manager complete with final settlement) → CHECKED_OUT, bed released, permanent stay + allocation history preserved.

Schema changes in `schema.prisma`:
- `CheckInEvent` / `CheckOutEvent` now store `operatorId`, `operatorRole` with explicit `@relation` names to `User`.
- `CheckoutRequest` adds `expectedCheckoutDate` (separate from actual on Stay), 4 actor FK columns (`createdById/approvedById/rejectedById/completedById` + timestamps), `rejectReason`, `settlementId` FK, plus three new composite tenant-scoped indexes.
- NEW `FinalSettlement` model: 16 integer Paise fields (rent/other/invoice/payments/deposit/outstanding/refund/net-payable/net-refundable), linked to `stayId` and `checkoutRequestId` with set-nullable FKs.
- New indexes on Stay for operational queries.

API (NestJS, `JwtAuthGuard` + `@Roles(...)` per endpoint):
- `POST /residents/:id/check-in`, `GET /residents/:id/stay`, `GET /residents/me/stay`, `POST /residents/me/checkout-request`, `GET /residents/me/checkout-request`, `GET /residents/me/stay/settlement`
- New `CheckoutRequestsController`: list/get/approve/reject/complete/settlement-preview endpoints
- `GET /beds/:id/history` on `BedsController`: paginated chronological occupancy.
- Occupancy service summarize now reports `available, allocated, occupied, checkoutPending, maintenance, reserved, blocked` with logical status filters.

Lifecycle service FSM extended with 5 new Phase 9 transitions covering READY→ACTIVE→CHECKOUT_REQUESTED→(revert ACTIVE | CHECKED_OUT)→ARCHIVED.

Settlement: pure calculation from existing `Invoice`, `InvoiceItem`, `Payment(STATUS=SUCCESS)`, `Deposit(amount/held/refunded)` models; **no auto-refund or auto-deduction performed**; numbers persisted to `FinalSettlement` record for the UI. `financiallySettled=false` is returned explicitly whenever there are rupees still owed; request is moved to `COMPLETED` operationally so bed can still be recycled for next guest.

Concurrency: every mutation uses `$transaction(Serializable)` with status-conditional `updateMany` locks (established pattern from allocation). 23 scenarios cover check-in, checkout, bed history, tenant isolation and 2 Promise.all concurrency races; test file `apps/api/test/stay-operations.spec.ts` reuses `createTestApp` from prior phases.

RBAC: RESIDENT self-serve (own stay, own checkout request, own settlement); PG_STAFF read-only; PG_MANAGER can check-in, approve/reject, complete; PG_OWNER same plus full financial settlement visibility; SUPER_ADMIN deferred.

Audit events added (safe metadata only — never secrets): `CHECKIN_COMPLETED`, `CHECKOUT_REQUESTED`, `CHECKOUT_APPROVED`, `CHECKOUT_REJECTED`, `CHECKOUT_COMPLETED`, `FINAL_SETTLEMENT_CREATED`, plus additional `STAY_STATUS_CHANGED`, `BED_OCCUPANCY_CHANGED`, `RESIDENT_LIFECYCLE_CHANGED` in the same transactions.

UI additions: Owner & Manager Checkouts management dashboard (`/owner/checkouts`, `/manager/checkouts`) with tab filters, approve/reject/complete modals with settlement preview; Bed Details & Permanent Historical Occupancy timeline (`/owner/beds/:id`, `/manager/beds/:id`); Occupancy dashboard with allocated & checkout-pending counters and hierarchy filters; Resident PWA stay operations (`/resident`) with Ready for Check-in, Active stay, Checkout Request modal, and itemized Final Settlement card; Migration SQL `20240922220000_phase9_stay_ops`.

Documentation: `docs/PHASE9.md` with 14 sections covering domain flow, transitions, checkout lifecycle, bed history, settlement behavior, API endpoints, RBAC, tenant isolation, concurrency, database changes, audit, test coverage, UI implementation, and known limitations.

## Phase 10 — Multi-Channel Notification & Communication Engine

WhatsApp-first multi-channel communication engine with automated SMS fallback, Email channel, deterministic deduplication, tenant isolation, and automated rent reminders.

Schema changes in `schema.prisma`:
- `enum NotificationChannel`: added `SMS` (`WHATSAPP`, `SMS`, `EMAIL`, `IN_APP`, `PUSH`).
- `enum NotificationStatus`: added `PENDING`, `SENDING`, `CANCELLED` (`PENDING`, `QUEUED`, `SENDING`, `SENT`, `DELIVERED`, `FAILED`, `CANCELLED`).
- `Notification` model: complete tenant-isolated delivery log with composite indexes on `(tenantId, createdAt)`, `(tenantId, status)`, `(tenantId, channel)`, `(tenantId, recipient)`, `(tenantId, idempotencyKey)`.
- `TenantNotificationSettings` model: per-tenant channel toggles (`whatsappEnabled`, `smsEnabled`, `emailEnabled`) and rent reminder days array.
- Migration SQL: `20240922230000_phase10_notifications/migration.sql`.

Engine & Architecture:
- Provider abstraction (`NotificationProvider`, `WhatsAppProvider`, `SmsProvider`, `EmailProvider`) with in-memory test stubs (`StubWhatsAppProvider`, `StubSmsProvider`, `StubEmailProvider`).
- Intelligent Router (`NotificationRouterService`): resolves recipient contact info and tenant settings, defaults to WhatsApp, automatically routes to SMS on WhatsApp failure or outage.
- Robust Core Service (`NotificationsService`): non-blocking dispatch, template rendering, deterministic composite idempotency keys, delivery retry, audit logging (`NOTIFICATION_SENT`, `NOTIFICATION_SENT_FALLBACK`, `NOTIFICATION_FAILED`, `NOTIFICATION_SETTINGS_UPDATED`).
- Templates: 21+ notification event types (`RESIDENT_OTP`, `RESIDENT_WELCOME`, `KYC_STARTED`, `KYC_VERIFIED`, `KYC_FAILED`, `BED_ALLOCATED`, `INVOICE_GENERATED`, `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `RENT_DUE_REMINDER`, `RENT_DUE_TODAY`, `RENT_OVERDUE`, `CHECKIN_READY`, `CHECKIN_COMPLETED`, `CHECKOUT_REQUESTED`, `CHECKOUT_APPROVED`, `CHECKOUT_REJECTED`, `CHECKOUT_REMINDER`, `CHECKOUT_COMPLETED`, `FINAL_SETTLEMENT_AVAILABLE`, `RECEIPT_AVAILABLE`, `DIRECT_MESSAGE`).
- Domain Event Hookups: non-blocking triggers across Payments, Billing, StayOps, Allocation, and KYC services.
- BullMQ Worker & Scheduler: queue worker for `notifications` queue, hourly scheduler for `notification-reminders` sweep.
- API Endpoints: `GET /notifications`, `GET /notifications/settings`, `PUT /notifications/settings`, `POST /notifications/send`, `POST /notifications/reminders/run`, `GET /notifications/:id`, `GET /resident/notifications`.
- UI: Owner/Manager Notification dashboard (`/owner/notifications`, `/manager/notifications`) with metrics, channel/status filters, settings drawer, direct send modal, and payload detail viewer; Resident portal notifications feed (`/resident`).
- Test Suite: `apps/api/test/notifications.spec.ts` covering WhatsApp delivery, SMS fallback, email, failure handling, settings, idempotency, tenant isolation, and RBAC.

## Phase 11 — Super Admin, Tenant Management, Platform Analytics & Public PG Discovery

Centralized platform control plane (Super Admin) and public discovery platform for prospective residents.

Schema changes in `schema.prisma`:
- `enum TenantVisibility`: `PUBLIC`, `UNLISTED`, `SUSPENDED`.
- `model TenantPublicProfile`: one-to-one relation with `Tenant`, storing display name, slug, descriptions, gender policy, food details, starting price, room sharing options, verified amenities, house rules, cover and logo media, public contact info, address, state, city, pincode, GIS latitude and longitude coordinates.
- Composite indexes on `(visibility, city)`, `(visibility, locality)`, `(latitude, longitude)`, `(startingPricePaise)`.
- SQL Migration: `20240922240000_phase11_platform_discovery/migration.sql`.
- Tenant Scoped Models registration: `TenantPublicProfile` added to `TENANT_SCOPED_MODELS`.

Platform Control Plane (Super Admin):
- RBAC Guarding: Only users with `isPlatformSuperAdmin: true` (`PLATFORM_SUPER_ADMIN` role) can access `/platform/*` endpoints. Regular PG owners and managers are strictly forbidden (403).
- 10 KPI Drill-Down Dashboard: Total tenants, active tenants, suspended tenants, deactivated tenants, total properties, total rooms, total beds, occupied beds, available beds, overall occupancy rate (%).
- Explicit Phase 12 SaaS Billing Boundary: Platform revenue & owner dues card explicitly returns unconfigured state (`configured: false`, `totalRevenuePaise: 0`, note: `Platform subscription billing is not configured yet. Reserved for Phase 12`) and never conflates resident payments with platform software revenue.
- Live Global Bed Analytics: Bed inventory distribution (occupied, available, maintenance, blocked) and PG-by-PG occupancy breakdown table.
- Property Hierarchy Tree: Multi-level drill-down from Tenant → Properties → Buildings → Floors → Rooms → Individual Beds with masked resident identities (`J*** D***`).
- Tenant Fleet Operations: Full tenant lifecycle state machine (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`) with automatic public visibility synchronization, owner account provisioning/reassignment, and cross-tenant global search across PGs, properties, and owners.
- Platform Audit Trail: Real-time governance event stream with sanitized metadata.

Public PG Discovery & Branded Web Portals:
- Unauthenticated discovery search (`GET /public/pgs`) with city, locality, gender policy, food included, budget filters, and sorting. Only returns `ACTIVE` + `PUBLIC` listings.
- GIS Geolocation & Near-Me Search (`GET /public/pgs/nearby`): Haversine great-circle distance computation in kilometers.
- Dynamic Cities browse (`GET /public/pgs/cities`): Active PG counts per city.
- Branded PG Profile (`GET /public/pgs/:slug`): Public profile with verified amenities, room types, rules, open-source OpenStreetMap preview, and direct owner contact.
- Open-Redirect Prevention: External custom URLs are validated against strict RFC/URL patterns, stripping or rejecting dangerous schemes like `javascript:` or `data:`.
- Privacy Guarantee: Zero leakage of private resident identities, staff user records, or internal database IDs in public discovery.

Frontend Implementations:
- Super Admin layout & navigation (`/admin/layout.tsx`).
- Super Admin dashboard with 10 KPI drill-downs & global search (`/admin/page.tsx`).
- Tenant fleet directory & onboarding modal (`/admin/pgs/page.tsx`).
- Single tenant management & property hierarchy (`/admin/pgs/[id]/page.tsx`).
- Live bed analytics deep-dive (`/admin/analytics/page.tsx`).
- Platform audit feed (`/admin/activity/page.tsx`).
- Public landing page with search hero & city hubs (`/page.tsx`).
- Public PG discovery with near-me GPS & filters (`/find-pg/page.tsx`).
- Cities directory with dynamic counts (`/cities/page.tsx`).
- Branded PG web page with rooms, amenities, rules & map (`/pg/[slug]/page.tsx`).
- Owner public profile editor (`/owner/public-profile/page.tsx`).
- LocationPicker component with OpenStreetMap embed & GPS detect (`components/location-picker.tsx`).

Testing & Quality:
- Comprehensive integration test suite: `apps/api/test/platform-discovery.spec.ts` covering Super Admin RBAC, 10 KPI metrics, tenant provisioning, lifecycle state transitions, owner reassignment, hierarchy, bed analytics, global search, activity logs, owner profile updates, public discovery, GIS Haversine near-me search, slug resolution, and open-redirect defenses.
- Complete documentation: `docs/PHASE11.md`.

## Phase 12 — SaaS Subscription, Plans, Entitlements & Platform Revenue

Commercial B2B SaaS platform monetization layer with database-driven plans, server-side entitlement enforcement, subscription state machines, commercial invoicing, coupons, automated BullMQ lifecycle sweeps, and strict financial domain separation.

Schema changes in `schema.prisma`:
- Added enums: `SubscriptionStatus`, `BillingCycle`, `SubscriptionInvoiceStatus`, `SubscriptionPaymentStatus`, `EntitlementValueType`, `CouponDiscountType`.
- Added models: `SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `SubscriptionInvoice`, `SubscriptionPayment`, `Coupon`, `CouponRedemption`.
- Tenant relations updated: `subscriptions`, `subscriptionInvoices`, `subscriptionPayments`.
- Migration SQL: `20240922250000_phase12_subscriptions/migration.sql`.
- Tenant-scoped model registry: Added `Subscription`, `SubscriptionInvoice`, `SubscriptionPayment`, `CouponRedemption` to `packages/database/src/tenant-models.ts`.

Engine & Architecture:
- Core Module: `@Global()` `SubscriptionsModule` with `SubscriptionsService`, `EntitlementsService`, `PlansService`, and `CouponsService`.
- Server-side Entitlement Enforcement: `EntitlementsService` guards `MAX_PROPERTIES` and `MAX_BEDS` on `PropertyService`, and `MAX_RESIDENTS` on `ResidentsService`. Throws custom `PlanLimitReachedException` (HTTP 403) with `{ code: 'PLAN_LIMIT_REACHED', feature, limit, current, upgradeRequired: true }`.
- Subscription State Machine: Autonomous management of `TRIAL`, `ACTIVE`, `PAST_DUE`, `GRACE_PERIOD`, `SUSPENDED`, `CANCELLED`, `EXPIRED`.
- Strict Financial Domain Separation: Resident rental payments (`Invoice`, `Payment`) are never conflated with SaaS platform software fees. Platform revenue is computed exclusively from `SubscriptionPayment` (`status = 'SUCCESS'`).
- Commercial Invoicing & Atomic Payments: `APN-SUB-YYYYMM-XXXX` invoice format, 18% GST calculation, coupon discounts, and atomic payment settlement via `$transaction`.
- Lifecycle Worker & Sweeps: Added `subscription-lifecycle` queue and scheduler to `apps/worker/src/main.ts` running hourly automated sweeps for trial expiration warnings, renewal invoicing, grace-period transitions, and delinquency suspensions.
- Notifications: 14 new dedicated SaaS subscription notification event types and templates.

Frontend Implementations:
- Owner Billing Dashboard (`/owner/billing/page.tsx`): Current plan card, resource quota progress meters, invoice & payment receipt history, and pay modal with coupon validation.
- Owner Plan Comparison & Upgrade (`/owner/billing/plans/page.tsx`): 4-tier plan comparison (Starter, Growth, Professional, Enterprise), monthly/annual toggle with discount badge, feature breakdown, and upgrade/downgrade workflows.
- Super Admin Fleet Subscriptions (`/admin/subscriptions/page.tsx`): Filterable fleet directory, status indicators, and manual action modal (trial extension, force activation, plan overrides, account suspension/reactivation).
- Super Admin Plans & Pricing (`/admin/plans/page.tsx`): Tier configuration, feature quota definitions, and custom plan creator.
- Super Admin Platform Revenue (`/admin/revenue/page.tsx`): Real-time MRR, ARR, total collected SaaS revenue, plan revenue breakdown, and PG revenue leaderboard.
- Super Admin Pending Dues (`/admin/pending-payments/page.tsx`): Delinquency drill-down of unpaid owner software invoices with overdue aging and reminder triggers.
- Navigation updates: Added "Plan & Billing" to Owner sidebar; added "Subscriptions", "Plans & Pricing", "Revenue Analytics", and "Pending Dues" to Super Admin sidebar; updated Admin KPI card 10 to display live MRR & ARR.

Testing & Documentation:
- Integration test suite: `apps/api/test/subscriptions.spec.ts` covering 7 test categories (plan seeding, automatic trial provisioning, server-side entitlement enforcement, coupon & upgrade flows, usage-checked downgrades, financial domain separation, and lifecycle sweeps).
- Complete documentation: `docs/PHASE12.md`.

## Phase 13 — Production Readiness & Hardening

Comprehensive system-wide security, reliability, isolation verification, error recovery, and infrastructure hardening across NestJS API, BullMQ Worker, Next.js Web PWA, and shared packages.

API Security & Server Hardening:
- Configured 1MB body parser payload limits (`json` and `urlencoded`) in `apps/api/src/main.ts` to defend against large payload DoS attacks.
- Configured dynamic CORS whitelist supporting comma-separated `CORS_ORIGIN` entries, localhost ports, and subdomain wildcarding.
- Enabled NestJS shutdown hooks (`app.enableShutdownHooks()`) for graceful termination.
- Secured Swagger documentation (`/docs`): disabled by default in production, gated behind `ENABLE_SWAGGER=true`.

Exception Sanitization & Correlation IDs:
- Hardened `AllExceptionsFilter` (`apps/api/src/common/all-exceptions.filter.ts`):
  - Request ID tracing: extracts incoming `x-request-id` or generates `crypto.randomUUID()`, returning it on both headers and error payloads.
  - Safe error sanitization: suppresses stack traces and raw error messages in production for 500s.
  - Domain error preservation: preserves business error codes (`PLAN_LIMIT_REACHED`, `TENANT_CONTEXT_MISSING`, `INVALID_CREDENTIALS`).
  - Prisma database error translation: translates `P2002` (unique violation) to HTTP 409 Conflict and `P2025` (record not found) to HTTP 404 Not Found without leaking internal table schema or SQL.

Health & Readiness Probes:
- Hardened `HealthService` (`apps/api/src/health/health.service.ts`): eliminated Redis socket leaks on ping checks by using `client.quit()` / `client.disconnect()` in a `finally` block.
- Updated `HealthController` (`apps/api/src/health/health.controller.ts`): returns HTTP 503 Service Unavailable whenever PostgreSQL or Redis probes fail, allowing orchestrators (Kubernetes/Docker) to handle pod health appropriately.

Authentication & Session Hardening:
- Implemented RFC 6819 Refresh Token Reuse Detection in `AuthService` (`apps/api/src/auth/auth.service.ts`): attempting to use an already revoked refresh token triggers immediate revocation of all active refresh tokens for the user and clears authentication cookies.
- Added Redis-backed login rate limiting & lockout (`auth:failed_login:<identifier>`) with 15-minute lockouts after 5 consecutive failures.
- Standardized Argon2id password hashing options (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`) via `SECURE_ARGON2_OPTIONS` and exported `hashPassword` helper.

Tenant Isolation Enforcement:
- Audited all controller entrypoints for tenant scoping.
- Added explicit tenant boundary verification to `OwnerBillingController.getInvoiceDetail` (`apps/api/src/subscriptions/owner-billing.controller.ts`), throwing `NotFoundException` if an invoice ID belongs to another tenant.
- Verified and enforced `tenantId` checking across core and subscription models.

Worker & Redis Reliability:
- Hardened IORedis connections in `apps/worker/src/main.ts` with linear/exponential backoff retry strategy (`Math.min(times * 100, 3000)`) and error listener logging.
- Ensured BullMQ worker queues handle graceful shutdown signals without dropping in-flight jobs.

Frontend & SEO Hardening:
- Enhanced API client (`apps/web/lib/api.ts`) with automatic 401 handling, redirecting to login and clearing storage, plus network error normalization and `x-request-id` header pass-through.
- Added React Error Boundary (`apps/web/app/error.tsx`) with user-friendly recovery and request ID display.
- Added branded 404 Not Found page (`apps/web/app/not-found.tsx`).
- Implemented `robots.txt` (`apps/web/app/robots.ts`) restricting crawler access to private portals (`/owner/*`, `/resident/*`, `/admin/*`, `/manager/*`, `/staff/*`) while allowing public discovery (`/pg/*`, `/find-pg`, `/cities`).
- Implemented dynamic XML Sitemap (`apps/web/app/sitemap.ts`) for public PG discovery and landing pages.

Configuration & Environment Validation:
- Enhanced `packages/config/src/index.ts` with strict production validation rules:
  - Rejects `OTP_DEV_BYPASS=true` in `NODE_ENV=production`.
  - Rejects placeholder demo secrets for `JWT_SECRET` and `JWT_REFRESH_SECRET` in production.

Security & Isolation Integration Test Suite:
- Created comprehensive integration test suite `apps/api/test/production-hardening.spec.ts` covering:
  - Cross-tenant resource access rejection (404/403).
  - Cross-tenant host mismatch detection (foreign JWT against foreign subdomain host).
  - RFC 6819 refresh token reuse detection and full session revocation.
  - Super Admin endpoint access control (preventing tenant staff access).
  - Public discovery data privacy (zero resident/PII leakage).
  - Liveness and readiness health checks.

Documentation:
- Complete production readiness documentation in `docs/PHASE13.md`.

## Phase 14 — Data Architecture, History Rules & Analytics Strategy UI/UX

Implemented the complete UI/UX design mandated by the 14-page ApnaSpace Data technical specification ("ApnaSpace Data: Data architecture, history rules & analytics strategy").

Key Additions:
- **PG Owner Analytics & Intelligence Screen (`/owner/analytics`)**:
  - Executive KPI Ribbon: Occupancy rate vs 30D baseline, Net Collections vs Invoiced, Active Anomaly signals counter, and Section 10 OLTP Reconciliation proof (₹0 drift).
  - Presentation Layer Currency Toggle: Instant switching between ₹ Rupees display and raw integer Paise (sub-units), illustrating Section 2 storage principles.
  - Anomaly Radar & Triage: Interactive evaluation cards for the 5 Section 9.2 signals (`OCCUPANCY_DROP`, `COLLECTION_GAP`, `FOOD_PER_HEAD`, `CHECKOUT_BACKLOG`, `OVERDUE_CLUSTER`) with a resolution modal for operator notes.
  - Occupancy Mart (30D): Interactive SVG chart comparing daily occupancy % against the 85% rolling baseline.
  - Collections & Invoicing Mart: Fact comparison highlighting Section 8.2 immutable invoices and negative reversing entries.
  - SCD Type 2 Timeline: Interactive date simulator demonstrating as-of date joins with versioned room tariffs (`valid_from`, `valid_to`, `row_hash`).
  - Section 10 Data Quality Suite: Live proof of 100% agreement between PostgreSQL OLTP and analytical warehouse facts.
  - Resident Platform & Privacy: Interactive visual flowchart of Cross-PG User platform identity + Type 4 KYC reuse with complete tenant financial isolation.
- **Platform Super Admin Data Warehouse Hub (`/admin/analytics`)**:
  - Visual Two Data Planes Topology: Interactive decoupled architecture from OLTP → Transactional Outbox → Kafka → 3-Layer Warehouse (Raw, Staging, Marts).
  - Freshness Targets SLA Matrix: Real-time telemetry monitoring for all 4 data products against target SLAs.
  - Kafka Event Envelope Inspector: Interactive JSON schema previewer for versioned Kafka events.
  - Pipeline Orchestration Toolbar: One-click actions for ingestion sweeps, OLTP historical backfill, and data quality audits.
- **Portal Navigation & Integration**:
  - Added `/owner/analytics` to `OwnerLayout` sidebar (`Analytics & Insights` with `Marts` badge) and `ManagerLayout`.
  - Added an attractive Data Warehouse Intelligence strip on the main Owner Dashboard (`/owner`).
- **Documentation**:
  - Comprehensive documentation in `docs/PHASE14.md`.

## Quality & Tenant Context Resolution Fix (Rent Plans & Residents Management)

- **Root Cause**:
  - In development on `localhost:3000` / `localhost:4000`, the HTTP `Host` header did not match any tenant custom domain in `TenantDomain`.
  - When requests were dispatched through NestJS RxJS interceptors and async microtasks, `AsyncLocalStorage.enterWith` lacked scope preservation across asynchronous controller subscriptions.
  - Furthermore, `authenticateAccessToken` did not fall back to user tenant memberships or support the client-side `X-Tenant-Id` header, causing `TenantContext.requireTenantId()` and `withTenantScope` Prisma extension to throw `TENANT_CONTEXT_MISSING` (`Tenant context is required`).
- **Fixes Applied**:
  - **API Multi-Source Tenant Resolution**:
    - Enhanced `TenantResolverService` with `resolveFromId` and `resolveTenant` methods.
    - Updated `TenantMiddleware` and `JwtAuthGuard` to read `x-tenant-id` header alongside verified host headers.
    - Enhanced `AuthService.authenticateAccessToken` to prioritize verified host domains, then client `X-Tenant-Id` header (validated against user's authenticated `TenantMembership`), then JWT payload, and fallback to user's primary membership on `localhost` (or first active tenant for platform super administrators).
  - **Context Scope Preservation**:
    - Rewrote `TenantInterceptor` using `TenantContext.run(store, () => next.handle().subscribe(...))` wrapped in an RxJS `Observable` to ensure `AsyncLocalStorage` tenant context persists across all controller handlers, async services, and Prisma query operations.
  - **Web Client Automatic Tenant Header Forwarding**:
    - Updated `apps/web/lib/api.ts` to inspect `localStorage.getItem('apnaspace_active_tenant_id')` and automatically attach `X-Tenant-Id` header to every API call.
    - Updated `LoginForm.tsx`, `residents-page.tsx`, and `properties/page.tsx` to persist `res.data.tenantId` into `apnaspace_active_tenant_id`.
  - **Rent Plans UX Resilience**:
    - Updated `RentPlansPage` (`apps/web/components/rent-plans-page.tsx`) with dismissible error banners, an inline "Sign in as Demo Owner" recovery action, and automatic form refresh.





