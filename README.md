# ApnaSpace — Operating System for Co-Living, Hostels & PGs

ApnaSpace is a modern, multi-tenant enterprise software-as-a-service (SaaS) platform built for Paying Guest (PG) accommodations, student hostels, and co-living operators across India. It seamlessly connects platform administrators, property operators, managers, and residents into a unified digital ecosystem.

---

## 🚀 Key Highlights & Capabilities

- **Multi-Tenant Architecture**: Complete logical and physical data isolation with host-based tenant domain resolution (`tenant.localhost` or custom branded domains).
- **Comprehensive Authentication Suite**:
  - **Staff & Admin**: Secure password authentication using Argon2id, JWT access tokens, HttpOnly refresh cookies, and RFC 6819 token reuse detection.
  - **Resident OTP Login**: Mobile-first authentication with Indian `+91` verification, 6-digit split boxes, automatic focus advance, clipboard paste support, and dev-mode bypass.
  - **Password Recovery**: Secure token-based recovery (`/login/forgot-password`, `/login/reset-password`) with OWASP-compliant enumeration defense and real-time password strength meter.
  - **Server-Verified Portal Routing**: Role-based access control (RBAC) ensuring unauthorized users cannot switch portals via URL manipulation.
- **Dedicated Portals**:
  - 🛡️ **Platform Super Admin** (`/admin`): Global telemetry, tenant onboarding, subscription plans, platform revenue, operator payouts, audit logs, and settings.
  - 🏢 **PG Owner** (`/owner`): Portfolio oversight, occupancy grid, rent plans, invoicing, payment tracking, staff management, and SaaS billing.
  - 🏠 **PG Manager** (`/manager`): Daily operations, bed allocations, check-ins, checkout notices, mess attendance, and maintenance tickets.
  - 📱 **Resident** (`/resident`): Paperless KYC verification, rent payments (UPI/Cards), digital rent receipts, tenancy agreements, and complaint ticketing.
  - 🌐 **Public Discovery** (`/find-pg`): City-wise exploration, property detail pages (`/pg/[slug]`), SaaS pricing, and operator onboarding.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Web App** | Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Responsive PWA-ready design |
| **Backend REST API** | NestJS 11, TypeScript, Express, Helmet, Swagger OpenAPI, Pino Logging |
| **Worker & Jobs** | NestJS with BullMQ, Redis-backed automated sweeps (rent reminders, subscription lifecycle) |
| **Database & ORM** | PostgreSQL with Prisma ORM 6.x |
| **Cache & Sessions** | Redis (with in-memory fallback support via `ioredis-mock`) |
| **Validation** | Zod schemas shared across frontend and backend (`@apnaspace/validation`) |
| **Monorepo Tooling** | Turborepo, pnpm workspaces |

---

## 📁 Repository Structure

```text
ApnaSpace/
├── apps/
│   ├── web/                     # Next.js 15 App Router web application
│   │   ├── app/
│   │   │   ├── admin/           # Super Admin Portal (/admin/*)
│   │   │   ├── owner/           # PG Owner Portal (/owner/*)
│   │   │   ├── manager/         # PG Manager Portal (/manager/*)
│   │   │   ├── resident/        # Resident Self-Service Portal (/resident/*)
│   │   │   ├── login/           # Universal Auth Suite (/login, /forgot-password, /reset-password)
│   │   │   ├── select-role/     # Server-verified portal destination selector
│   │   │   ├── register/        # Operator onboarding & resident invite gateway
│   │   │   ├── pricing/         # Transparent SaaS pricing & tier matrix
│   │   │   ├── terms/           # Terms of Service documentation
│   │   │   ├── privacy/         # Privacy Policy & compliance disclosures
│   │   │   ├── find-pg/         # Public accommodation discovery engine
│   │   │   └── pg/[slug]/       # Branded property showcase pages
│   │   ├── components/auth/     # Reusable authentication UI components
│   │   └── lib/api.ts           # Centralized API fetcher with token propagation
│   ├── api/                     # NestJS 11 REST API
│   │   └── src/
│   │       ├── auth/            # AuthController, AuthService, OtpService, JWT Guards
│   │       ├── tenant/          # Host resolver, tenant context, isolation interceptor
│   │       ├── property/        # Building, floor, room, bed hierarchy
│   │       ├── residents/       # Resident lifecycle, stays, KYC gates
│   │       ├── billing/         # Invoices, rent plans, payments, receipts
│   │       ├── subscriptions/   # B2B SaaS plans, coupons, commercial invoicing
│   │       ├── platform/        # Super Admin tenant management & analytics
│   │       └── notifications/   # Multi-channel notification engine (WhatsApp/SMS)
│   └── worker/                  # BullMQ background job processor
├── packages/
│   ├── database/                # Prisma schema, migrations, and seed scripts
│   ├── validation/              # Zod validation schemas & shared DTOs
│   ├── config/                  # Validated environment configuration
│   ├── types/                   # Shared TypeScript type definitions
│   ├── ui/                      # Design tokens (colors, radii, typography)
│   ├── tsconfig/                # Strict base TypeScript configurations
│   └── eslint-config/           # Monorepo code standards & lint rules
├── docs/                        # Detailed architectural phase specifications (PHASE4 - PHASE13)
└── infra/                       # Docker Compose local services (Postgres, Redis)
```

---

## ⚡ Quick Start & Local Setup

### 1. Prerequisites
- **Node.js**: `>= 20.11.0`
- **pnpm**: `9.15.4` (`npm install -g pnpm`)
- **Docker & Docker Compose** (for PostgreSQL and Redis)

### 2. Environment Setup
```bash
# Clone the repository
git clone <repo-url>
cd ApnaSpace

# Copy local environment files
cp .env.example .env
cp apps/web/.env.local.example apps/web/.env.local
```

### 3. Start Database & Redis
```bash
docker compose -f infra/docker-compose.yml up -d
```

### 4. Install Dependencies & Seed Database
```bash
# Install all workspace packages
pnpm install

# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Seed synthetic demo data (Admins, Tenants, Properties, Beds, Residents)
pnpm db:seed
```

### 5. Start Development Servers
```bash
pnpm dev
```
- **Web Application**: [http://localhost:3000](http://localhost:3000)
- **REST API Server**: [http://localhost:4000](http://localhost:4000)
- **Interactive Swagger Docs**: [http://localhost:4000/docs](http://localhost:4000/docs)

---

## 🔑 Demo Accounts & Test Credentials

The database seed provides ready-to-test accounts for every portal role. You can log in directly at [http://localhost:3000/login](http://localhost:3000/login) using the **Quick Fill Demo Buttons** or with the following credentials:

| Portal Role | Login Identifier | Password / Verification | Dashboard URL | Direct 1-Click Access |
| :--- | :--- | :--- | :--- | :--- |
| **Platform Super Admin** | `admin@apnaspace.example` | `Password123!` | [`/admin`](http://localhost:3000/admin) | Supported on [`/admin`](http://localhost:3000/admin), [`/admin/login`](http://localhost:3000/admin/login) & `/login` |
| **PG Owner (Demo Alpha)** | `owner@demo-a.example` | `Password123!` | [`/owner`](http://localhost:3000/owner) | Supported on [`/owner`](http://localhost:3000/owner) & `/login` |
| **PG Manager (Demo Alpha)**| `manager@demo-a.example` | `Password123!` | [`/manager`](http://localhost:3000/manager) | Supported on `/login` |
| **Resident Alpha (OTP)** | `+910000000012` | Code: `123456` *(Dev bypass)* | [`/resident`](http://localhost:3000/resident) | Supported on [`/resident`](http://localhost:3000/resident) & `/login` |
| **Resident Beta (OTP)** | `+910000000022` | Code: `123456` *(Dev bypass)* | [`/resident`](http://localhost:3000/resident) | Supported on `/login` |
resident1@demo-pg-alpha.example || Password: Password123!



> **Self-Service Access Gates**: All three primary portals — [Super Admin Platform](http://localhost:3000/admin), [Owner Management](http://localhost:3000/owner), and [Resident Portal](http://localhost:3000/resident) — feature dedicated unauthenticated access screens with **1-Click Demo Sign-In** buttons. Clicking the demo button instantly provisions cryptographic JWT tokens, stores user session state, and connects to live PostgreSQL database metrics without manual password typing.

---

### 🛡️ Platform Super Admin Portal Features (`/admin`)

- **Central Platform Hub** ([`/admin`](http://localhost:3000/admin)):
  - Live cross-tenant telemetry: total PG operators, total properties, active residents, MRR/ARR tracking, and commercial subscription status.
  - Interactive monthly revenue vs platform commission SVG charts.
  - Real-time audit stream populated directly from backend auth and session events.
  - 1-Click Demo Super Admin Sign-In directly on the dashboard banner, sidebar, and header.
- **Tenants & Operators** ([`/admin/pgs`](http://localhost:3000/admin/pgs)): Full multi-tenant directory with city, status, and subscription tier filters, plus integrated operator provisioning modal (`POST /platform/tenants`).
- **Tenant Fleet Inspector** ([`/admin/pgs/[id]`](http://localhost:3000/admin/pgs/c4571888-5cc2-483f-9d75-e1260803819b)): Deep-dive into individual PG brand hierarchies, branch lists, bed capacities, and operator contacts.
- **Global Properties** ([`/admin/properties`](http://localhost:3000/admin/properties)): Cross-operator property inventory with occupancy rates and branch statuses.
- **Platform Users & Roles** ([`/admin/users`](http://localhost:3000/admin/users)): Complete user database across Super Admins, PG Owners, Managers, and Residents.
- **Operator Subscriptions** ([`/admin/subscriptions`](http://localhost:3000/admin/subscriptions)): SaaS subscriptions, plan entitlements, renewal dates, and status management.
- **Payments & Revenue** ([`/admin/revenue`](http://localhost:3000/admin/revenue)): Platform subscription revenue tracking, transaction logs, and commission reconciliations.
- **Payouts & Commissions** ([`/admin/payouts`](http://localhost:3000/admin/payouts)): Operator bank payouts, commission splits, and payment batch history.
- **Audit & Governance Logs** ([`/admin/activity`](http://localhost:3000/admin/activity)): Tamper-evident administrative audit trail with live refresh and actor tracking.
- **Platform Configuration** ([`/admin/settings`](http://localhost:3000/admin/settings)): General platform parameters, JWT expiration TTLs, session reuse revocation toggles, and payment gateway bindings.

---

### 🏢 Owner Management Portal Features (`/owner`)

- **Live Operational Dashboard**: Real-time KPI metrics calculated from database records:
  - Total collections & billed amounts (`/invoices`)
  - Bed utilization & occupancy rate (`/occupancy`)
  - Active & invited resident counts (`/residents`)
  - Overdue collections & pending action alerts
- **Properties & Hierarchy** ([`/owner/properties`](http://localhost:3000/owner/properties)): Branch list with building, room, and bed counts plus an integrated modal to create new PG properties (`POST /properties`).
- **Residents & KYC** ([`/owner/residents`](http://localhost:3000/owner/residents)): Invite residents via mobile, track onboarding progress, and allocate available beds.
- **Rooms & Bed Inventory** ([`/owner/rooms`](http://localhost:3000/owner/rooms)): Real-time bed slots with color-coded status badges (`AVAILABLE`, `OCCUPIED`, `MAINTENANCE`, `RESERVED`).
- **Occupancy Visual Grid** ([`/owner/occupancy`](http://localhost:3000/owner/occupancy)): Interactive room-by-room floor breakdown.
- **Invoices & Billing** ([`/owner/invoices`](http://localhost:3000/owner/invoices)): Full invoice ledger, automated monthly rent cycles, and manual/online payment recording.
- **Check-Out Management** ([`/owner/checkouts`](http://localhost:3000/owner/checkouts)): Move-out requests, inspection status, deduction calculation, and automated deposit refund settlements.
- **Notifications & Broadcasts** ([`/owner/notifications`](http://localhost:3000/owner/notifications)): Multi-channel notification center (WhatsApp, SMS, Email) with direct send and retry logs.
- **SaaS Subscription** ([`/owner/billing`](http://localhost:3000/owner/billing)): Plan tier details, usage quotas (properties, beds, residents), and platform upgrade invoices.
- **PG & Branch Settings** ([`/owner/settings`](http://localhost:3000/owner/settings)): Configure PG brand profile, night gate curfew hours, visitor policies, and billing day rules.

---

## 🔐 Authentication & Security Architecture

1. **Password Hashing (Argon2id)**:
   - Configured with `memoryCost: 65536`, `timeCost: 3`, `parallelism: 1` meeting high cryptographic standards.
2. **Session Security (Dual-Token Pattern)**:
   - **Access Token**: Short-lived (15 minutes), signed with `JWT_SECRET`, transmitted via Authorization Bearer header.
   - **Refresh Token**: Long-lived (30 days), stored in secure `HttpOnly`, `SameSite: lax` cookies.
3. **RFC 6819 Refresh Token Reuse Revocation**:
   - Every refresh operation rotates the token hash in the database.
   - Any attempt to reuse an already-revoked refresh token triggers an immediate automated breach revocation of **all** active user sessions.
4. **Brute-Force Rate Limiting**:
   - Redis-backed tracking of failed login attempts (`auth:failed_login:<id>`).
   - Accounts are locked out automatically for 15 minutes after 5 consecutive failed attempts.
5. **Resident Mobile Verification**:
   - Cryptographically hashed OTP values (HMAC-SHA256) stored in Redis with 300-second TTL.
   - Per-mobile and per-IP rate-limiting cooldowns preventing SMS bombing.

---

## 📜 Available Monorepo Scripts

Run these scripts from the root directory:

| Script | Command | Description |
| :--- | :--- | :--- |
| `dev` | `pnpm dev` | Starts all apps (`web`, `api`, `worker`) in development mode via Turborepo |
| `build` | `pnpm build` | Executes production builds for all packages and applications |
| `typecheck` | `pnpm typecheck` | Runs TypeScript `--noEmit` across all apps and packages |
| `lint` | `pnpm lint` | Runs ESLint checks across the entire monorepo |
| `test` | `pnpm test` | Runs Jest unit and integration test suites |
| `db:generate`| `pnpm db:generate` | Generates latest Prisma client code |
| `db:migrate` | `pnpm db:migrate` | Applies Prisma migrations in development |
| `db:seed` | `pnpm db:seed` | Seeds database with synthetic demo operators and residents |
| `db:push` | `pnpm db:push` | Synchronizes database schema directly without migration files |
| `deploy:preflight` | `pnpm deploy:preflight` | Runs automated production verification and migration deployment |

---

## 🚢 Production Deployment

ApnaSpace is fully containerized and production-ready. For comprehensive deployment instructions, container topologies, and cloud PaaS configurations, see the [Production Deployment Guide](docs/DEPLOYMENT.md).

### Quick Deployment Verification

Run the automated pre-flight check to validate environment variables, apply migrations, and build all services:

```bash
pnpm deploy:preflight
```

### Docker Compose Deployment

```bash
# 1. Prepare production environment variables
cp .env.production.example .env

# 2. Start all services (Postgres, Redis, API, Worker, Web)
docker compose -f infra/docker-compose.prod.yml up -d --build
```

---

## 📖 Phase Documentation

Detailed implementation walkthroughs and specifications are preserved in the `docs/` directory:

- [Phase 4: Property Structure & Room Hierarchy](docs/PHASE4.md)
- [Phase 5: Resident Lifecycle & Bed Allocation](docs/PHASE5.md)
- [Phase 6: KYC Verification Gate](docs/PHASE6.md)
- [Phase 7: Rent Plans & Digital Agreements](docs/PHASE7.md)
- [Phase 8: Invoices, Payments & Receipts](docs/PHASE8.md)
- [Phase 9: Check-in, Checkout & Occupancy Grid](docs/PHASE9.md)
- [Phase 10: Multi-Channel Notification Engine](docs/PHASE10.md)
- [Phase 11: Super Admin & Public PG Discovery](docs/PHASE11.md)
- [Phase 12: B2B SaaS Subscriptions & Commercial Billing](docs/PHASE12.md)
- [Phase 13: Production Readiness, Security & Resiliency](docs/PHASE13.md)

---

## ⚖️ License & Compliance

ApnaSpace is proprietary software developed for enterprise property operators. All rights reserved © 2026 ApnaSpace Technologies Pvt Ltd.
