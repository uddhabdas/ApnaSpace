# ApnaSpace Project Blueprint

Multi-tenant SaaS for PG, hostel, and co-living operators. One product serves many PGs: each customer is a **tenant** with its own subdomain or domain, settings, branding, and isolated operational data. Money is stored in **integer paise**. Application logic is generic—demo environments use synthetic tenants only.

---

## 1. Product overview

ApnaSpace replaces spreadsheets, WhatsApp threads, and ad hoc UPI screenshots with a single system for inventory, residents, rent, verified payments, stay lifecycle, and owner analytics.

| Stakeholder | Primary value |
|-------------|----------------|
| PG owner | Occupancy visibility, controlled payment modes (gateway vs zero-MDR bank transfer), audit trail, public listing |
| PG manager | Faster onboarding, manual payment verification queue, check-in/checkout workflows |
| Resident | OTP login, clear invoices, optional DigiLocker KYC once per platform identity |
| ApnaSpace (platform) | SaaS subscriptions, fleet governance, discovery marketplace |

**Two money domains (never mixed):**

| Domain | Who pays | Examples |
|--------|----------|----------|
| PG operations | Residents → PG | Rent, deposit, mess (future) |
| ApnaSpace SaaS | PG owner → ApnaSpace | Monthly/annual software plan |

```mermaid
flowchart LR
  subgraph pg_ops [PG operational billing]
    R[Resident] -->|rent deposit| INV[Invoice Payment Receipt]
    INV --> PG[(PG tenant ledger)]
  end
  subgraph saas [ApnaSpace SaaS billing]
    O[PG owner] -->|subscription| SUB[Subscription invoice]
    SUB --> AP[(Platform revenue)]
  end
```

---

## 2. Core principles

- **Tenant isolation** — PG-scoped rows carry `tenantId`. The API resolves tenant from HTTP `Host` and JWT; Prisma applies tenant scope on reads and writes.
- **Platform identity** — One person = one user (mobile). KYC and verification bind to the user; moving PGs does not wipe identity or force repeat DigiLocker if still valid.
- **Configurable behavior** — Payment modes, KYC mandatory flag, notification channels, and module toggles come from `TenantSettings` and feature flags—not hard-coded per PG.
- **Manual truth for offline money** — Bank transfer and cash require staff verification before an invoice is marked paid (avoids fake UTRs and gateway charges where the PG prefers direct credit).
- **Evolution** — Modular monolith in the repo today; production scale targets **microservices** and **Apache Kafka** for domain events, with **Nginx** at the edge.

---

## 3. Roles and portals

| Role | Portal | Responsibility |
|------|--------|----------------|
| Platform super admin | `/admin` | Tenant lifecycle, plans, fleet KPIs, platform revenue |
| PG owner | `/owner` | Configuration, billing modes, public profile, ApnaSpace subscription |
| PG manager | `/manager` | Residents, beds, payment verification, checkouts |
| PG staff | API / limited UI | Scoped read and assist |
| Resident | `/resident` | Onboarding, invoices, stay, checkout request |
| Public | `/`, `/find-pg`, `/pg/[slug]` | Discovery, no login |

---

## 4. Architecture diagrams

### 4.1 System context (who talks to what)

```mermaid
flowchart TB
  subgraph users [Users]
    PUB[Public visitor]
    RES[Resident]
    MGR[Manager Owner]
    ADM[Platform admin]
  end

  subgraph apnaspace [ApnaSpace platform]
    WEB[Next.js web PWA]
    API[NestJS API]
    WRK[Background workers]
    DB[(PostgreSQL)]
    REDIS[(Redis)]
  end

  subgraph external [External integrations]
    DL[DigiLocker HyperVerge]
    GW[Razorpay Cashfree]
    WA[WhatsApp Business API]
    SMS[SMS provider]
  end

  PUB --> WEB
  RES --> WEB
  MGR --> WEB
  ADM --> WEB
  WEB --> API
  API --> DB
  API --> REDIS
  WRK --> DB
  WRK --> REDIS
  API --> DL
  API --> GW
  WRK --> WA
  WRK --> SMS
```

### 4.2 Current application architecture (monorepo)

Single deployable API with domain modules; one web app; one worker process. Suitable for early production and fast iteration.

```mermaid
flowchart TB
  subgraph clients [Browser clients]
    W1[Public discovery]
    W2[Owner Manager]
    W3[Resident PWA]
    W4[Super admin]
  end

  subgraph apps [Monorepo apps]
    WEB[apps/web Next.js 15]
    API[apps/api NestJS 11]
    WORK[apps/worker BullMQ]
  end

  subgraph packages [Shared packages]
    DBPKG[packages/database Prisma]
    VAL[packages/validation Zod]
    CFG[packages/config]
  end

  subgraph data [Data stores]
    PG[(PostgreSQL)]
    RD[(Redis)]
  end

  W1 & W2 & W3 & W4 --> WEB
  WEB -->|REST JWT cookies| API
  API --> DBPKG --> PG
  API --> RD
  WORK --> DBPKG
  WORK --> RD
  API --> VAL
  WEB --> VAL
  API --> CFG
```

**Repository map**

| Path | Role |
|------|------|
| `apps/web` | UI: public, owner, manager, resident, admin |
| `apps/api` | REST API, Swagger when enabled |
| `apps/worker` | Overdue invoices, notifications, subscription sweeps |
| `packages/database` | Schema, migrations, seed |
| `packages/validation` | Request validation shared with web |
| `infra/docker-compose.yml` | Local Postgres 16 + Redis 7 |

### 4.3 Target production architecture (Nginx, microservices, Kafka)

Traffic enters through **Nginx** (TLS termination, hostname → tenant routing, rate limits, optional static caching). Application tier splits into services that communicate synchronously where needed and asynchronously via **Kafka** for durable domain events.

```mermaid
flowchart TB
  INT[Internet]

  subgraph edge [Edge]
    NGX[Nginx reverse proxy TLS routing limits]
  end

  subgraph presentation [Presentation]
    WEB[Next.js web]
  end

  subgraph services [Microservices target]
    ID[Identity and KYC service]
    PROP[Property and inventory service]
    RES[Residents and lifecycle service]
    BILL[Billing and invoices service]
    PAY[Payments and receipts service]
    STAY[Stay check-in checkout service]
    NOTIF[Notifications service]
    DISC[Public discovery service]
    SUB[Subscriptions SaaS service]
    ANALYTICS[Analytics ingest API]
  end

  subgraph messaging [Event bus]
    KFK[Apache Kafka topics]
  end

  subgraph data [Persistence]
    OLTP[(PostgreSQL primary)]
    CACHE[(Redis cache locks)]
    WH[(Analytics store warehouse or column DB)]
  end

  INT --> NGX
  NGX --> WEB
  NGX --> ID & PROP & RES & BILL & PAY & STAY & NOTIF & DISC & SUB

  ID & PROP & RES & BILL & PAY & STAY --> OLTP
  services --> CACHE

  BILL -->|InvoiceIssued| KFK
  PAY -->|PaymentVerified| KFK
  STAY -->|CheckoutCompleted OccupancyChanged| KFK
  NOTIF --> KFK

  KFK --> ANALYTICS
  ANALYTICS --> WH
  KFK --> NOTIF
```

**Typical Kafka topics (illustrative):** `tenant.occupancy.changed`, `billing.invoice.issued`, `payments.payment.verified`, `stay.checkout.completed`, `mess.charge.posted` (future), `analytics.fact.daily-tenant-snapshot`.

BullMQ on Redis remains acceptable for short-lived jobs until each job type has a Kafka consumer; migration is incremental, not a big-bang rewrite.

### 4.4 Multi-tenant request path

Every authenticated request must resolve **which PG** the caller belongs to. Cross-tenant access by UUID is rejected.

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Nginx
  participant W as Web or API
  participant T as Tenant resolver
  participant P as Prisma scoped DB

  B->>N: HTTPS Host demo-pg.apnaspace.com
  N->>W: Forward Host header
  W->>T: Resolve tenant from Host
  T->>W: tenantId branding settings
  B->>W: Authorization Bearer JWT
  W->>W: JWT tenantId must match resolved tenant
  W->>P: Query with tenantId filter
  P-->>W: Rows for this PG only
  W-->>B: Response
```

### 4.5 Property and occupancy model

```mermaid
flowchart TD
  TEN[Tenant PG operator]
  TEN --> PR[Property]
  PR --> BU[Building]
  BU --> FL[Floor]
  FL --> RM[Room rent defaults]
  RM --> BD[Bed status drives occupancy]

  BD --> AV[AVAILABLE]
  BD --> OC[OCCUPIED]
  BD --> RS[RESERVED MAINTENANCE BLOCKED]

  OC --> ST[Stay plus Allocation history]
  ST --> RESident[Resident lifecycle]
```

### 4.6 Resident lifecycle (state machine)

```mermaid
stateDiagram-v2
  [*] --> INVITED
  INVITED --> OTP_VERIFIED
  OTP_VERIFIED --> PROFILE_PENDING
  PROFILE_PENDING --> KYC_PENDING: KYC mandatory
  PROFILE_PENDING --> BED_ALLOCATED: KYC off
  KYC_PENDING --> KYC_VERIFIED
  KYC_VERIFIED --> BED_ALLOCATED
  BED_ALLOCATED --> AGREEMENT_PENDING: optional
  AGREEMENT_PENDING --> PAYMENT_PENDING
  BED_ALLOCATED --> PAYMENT_PENDING: skip agreement
  PAYMENT_PENDING --> READY_FOR_CHECKIN: rent satisfied
  READY_FOR_CHECKIN --> CHECKED_IN
  CHECKED_IN --> ACTIVE
  ACTIVE --> CHECKOUT_REQUESTED
  CHECKOUT_REQUESTED --> ACTIVE: rejected
  CHECKOUT_REQUESTED --> CHECKED_OUT: approved completed
  CHECKED_OUT --> ARCHIVED
```

KYC gate: when mandatory, allocation requires **KYC_VERIFIED** (DigiLocker or HyperVerge in production; stub in development).

### 4.7 Onboarding sequence (happy path)

```mermaid
sequenceDiagram
  participant O as Owner Manager
  participant API as API
  participant R as Resident
  participant DL as DigiLocker stub

  O->>API: Invite mobile number
  R->>API: OTP verify creates links user
  R->>API: Profile plus emergency contact
  R->>API: KYC start with consent
  R->>DL: Identity verification session
  DL-->>API: Webhook or poll VERIFIED
  O->>API: Allocate available bed
  API->>API: Create stay deposit row
  O->>API: Generate and issue invoice
  R->>API: Pay or submit bank UTR
  O->>API: Verify bank payment if offline
  API->>API: Lifecycle PAYMENT_PENDING to READY_FOR_CHECKIN
```

### 4.8 Payment modes (PG-controlled)

Tenant settings decide which options appear to residents. Both gateway and direct transfer can be enabled together.

```mermaid
flowchart TD
  START[Resident opens invoice]
  START --> CFG{PG payment settings}

  CFG -->|online enabled| GW[Razorpay Cashfree checkout]
  CFG -->|bank transfer enabled| BANK[Show PG bank details form UTR amount date]
  CFG -->|cash enabled| CASH[Pay at office manager records]

  GW --> WH[Signed webhook]
  WH --> AUTO[Auto mark payment SUCCESS allocate invoice]

  BANK --> PEND[PENDING verification queue]
  CASH --> PEND
  PEND --> MGR[Manager Owner checks bank or cash]
  MGR -->|approved| MAN[Manual confirm payment]
  MGR -->|rejected| REJ[Rejected with reason]
  MAN --> AUTO

  AUTO --> RCPT[Receipt RCPT sequence]
  AUTO --> LIFE[Update lifecycle if onboarding invoice]
```

| Mode | Gateway fee | Automation | Staff action |
|------|-------------|------------|--------------|
| Razorpay / Cashfree | MDR applies | Webhook-driven | Minimal |
| Direct bank transfer | None to gateway | None until verified | Match UTR to statement |
| Cash / other offline | None | None until verified | Confirm amount received |

### 4.9 Platform identity when changing PG

Historical financial and stay records stay with the PG where they occurred. Identity and KYC sit at platform level.

```mermaid
flowchart LR
  subgraph platform [Platform layer persists]
    U[User mobile]
    KYC[KYC status DigiLocker ref expiry]
  end

  subgraph pg_a [PG A tenant]
    SA[Stay history invoices at A]
  end

  subgraph pg_b [PG B tenant]
    SB[New stay at B]
  end

  U --- KYC
  U --> SA
  U -->|checkout archive| SA
  U -->|new invite same mobile| SB
  KYC -->|reuse if valid| SB
```

Rules:

- Leaving PG A: checkout completes; data at A is retained (not deleted).
- Joining PG B: same user; **no repeat DigiLocker** if verification is valid and policy unchanged.
- PG B sees verification status; collects only stay-specific fields (bed, rent terms, local emergency contact if needed).

### 4.10 Analytics and anomaly pipeline (target)

Operational database stays OLTP-focused. Analytics consumes **chunked** aggregates from Kafka or scheduled extracts so heavy reporting does not slow check-in or payment APIs.

```mermaid
flowchart LR
  subgraph oltp [Operational path]
    API[API services]
    API --> PGDB[(PostgreSQL)]
  end

  subgraph events [Event stream]
    API --> K[Kafka]
  end

  subgraph pipeline [Analytics pipeline]
    K --> ING[Ingest consumer]
    ING --> CH[Chunk jobs hourly daily]
    CH --> WH[(Metrics store)]
    CH --> RULE[Rule engine baselines]
    RULE --> FLAG[Flags anomalies]
    FLAG --> DASH[Owner analytics UI]
    WH --> DASH
  end
```

**Example owner signals (per property or whole PG):**

| Signal | Logic (illustrative) | Why it matters |
|--------|----------------------|----------------|
| Occupancy drop | Beds occupied vs 30-day baseline | Early vacancy or retention issue |
| Collection gap | Issued vs verified paid paise | Cash flow risk |
| Food cost per head | Mess spend divided by active residents vs baseline | Kitchen leakage or portion drift |
| Checkout backlog | Approved checkouts not completed | Bed recycle delay |
| Overdue rent cluster | Many overdue invoices same week | Policy or reminder gap |

Alerts are tenant-scoped; no cross-PG leakage in dashboards.

### 4.11 Notification flow (WhatsApp-first)

```mermaid
flowchart TD
  EVT[Domain event invoice issued payment verified checkout]
  EVT --> NS[Notifications service]
  NS --> SET[Tenant channel settings]
  SET --> ROUTE{Router}
  ROUTE -->|primary| WA[WhatsApp Business API]
  ROUTE -->|fallback| SMS[SMS provider]
  ROUTE -->|optional| EM[Email]
  WA -->|fail| SMS
  NS --> LOG[Notification log idempotent]
```

Templates cover OTP, KYC result, bed allocated, invoice issued, rent reminders, check-in ready, checkout status, receipt available, and SaaS billing (owner).

### 4.12 Deployment topology (production)

```mermaid
flowchart TB
  U[Users]
  U --> CDN[CDN optional]
  CDN --> NGX[Nginx]
  NGX --> WEBP[Web pods]
  NGX --> APIP[API pods]
  APIP --> PG[(Managed PostgreSQL)]
  APIP --> R[(Managed Redis)]
  WRKP[Worker pods] --> PG
  WRKP --> R
  WRKP --> K[Kafka cluster]
  CON[Analytics consumers] --> K
  CON --> WH[(Warehouse)]
```

Health checks: `GET /health` (liveness), `GET /health/ready` (Postgres + Redis; return 503 if dependency down). Secrets via environment or secret manager—never committed.

---

## 5. Domain summary

| Area | Main entities |
|------|----------------|
| Inventory | Property, building, floor, room, bed |
| People | User, tenant membership, resident profile, emergency contacts |
| Trust | ResidentKyc, consent, DigiLocker provider reference |
| Stay | Stay, allocation, check-in/out events, checkout request, final settlement |
| PG money | RentPlan, invoice, invoice item, deposit, payment, receipt |
| Platform money | Subscription plan, subscription, SaaS invoice, SaaS payment, coupon |
| Comms | Notification, tenant notification settings, templates |
| Growth | Tenant public profile, discovery search, enquiries (future) |
| Future modules | Complaints, mess, inventory, agreements eSign, marketplace—schema and flags exist |

---

## 6. What is built today

The following exists in the repository with API coverage, migrations, and integration tests unless noted.

**Platform foundation:** Monorepo (pnpm, Turborepo), Dockerized Postgres/Redis, CI, config validation, health endpoints.

**Security:** JWT auth for staff and residents, refresh token rotation with reuse revocation, RBAC, tenant-scoped Prisma, isolation tests, sanitized production errors, login rate limiting.

**Property:** Full hierarchy APIs, bed status, occupancy views, owner and manager UI.

**Residents:** Invite, OTP, profile, emergency contacts, concurrent-safe bed allocation, lifecycle service.

**KYC:** Consent, stub provider, mandatory gate before allocate, attempt history, staff read API.

**Billing:** Rent plans, stay terms, monthly billing with proration, draft/issue/cancel invoices, tenant invoice numbering, deposit on invoice, overdue worker.

**Payments:** Payment entities, stub gateway path, offline recording, receipt sequences, invoice balance and lifecycle bridge toward check-in readiness.

**Stay operations:** Check-in, checkout request workflow, settlement snapshot, bed history timeline, checkout dashboards, occupancy counters including allocated and checkout-pending.

**Notifications:** Multi-channel engine (stubs), templates, tenant settings, reminder sweeps, UI for staff and residents.

**Discovery and admin:** Super Admin KPIs and tenant fleet, public PG search (city, filters, near-me), branded `/pg/[slug]` pages, owner public profile editor.

**SaaS:** Plans, entitlements, usage limits, owner billing portal, admin revenue and pending dues.

**Hardening:** Request IDs, CORS and body limits, robots/sitemap for public SEO, security integration tests.

**Go-live gaps (called out explicitly):** Live Razorpay/Cashfree credentials, DigiLocker production credentials, WhatsApp Business API production sender, dedicated **pending bank verification** inbox UI polish, Kafka-based microservice split, full analytics warehouse and anomaly UI.

---

## 7. Roadmap integrations

| Integration | Purpose |
|-------------|---------|
| DigiLocker | Government-document-backed KYC |
| HyperVerge | Alternative certified IDV |
| Razorpay / Cashfree | Online UPI cards netbanking |
| WhatsApp Business API | Primary resident and owner alerts |
| Digio / Leegality | Rental agreement eSign |
| Nginx | Production edge routing and TLS |
| Apache Kafka | Service decoupling and analytics ingest |
| Warehouse (e.g. BigQuery, ClickHouse) | Owner analytics and anomaly detection |

---

## 8. Security and compliance posture

- Tenant boundary enforced on every PG-scoped API; foreign tenant IDs return 404/403.
- Residents see only their stays and invoices; managers see only their PG.
- KYC: store provider reference and status; do not persist full Aadhaar number in application tables.
- Payment: store UTR and gateway ids; manual verification audit for offline modes.
- Public discovery: no resident names or phone numbers on listing pages.
- Production: disable OTP dev bypass; enforce strong JWT secrets; optional Swagger off by default.

---

## 9. Technology stack

| Layer | Choice |
|-------|--------|
| Web | Next.js 15, App Router, PWA-oriented resident UI |
| API | NestJS 11, modular domains |
| Worker | BullMQ on Redis; Kafka consumers added with service split |
| ORM | Prisma on PostgreSQL |
| Cache / short queue | Redis |
| Event bus (target) | Apache Kafka |
| Edge (target) | Nginx |
| Identity (target) | DigiLocker, HyperVerge |
| Payments (target) | Razorpay, Cashfree + manual bank reconciliation |

Supplementary repository docs: `README.md`, `CHANGELOG.md`, `docs/PHASE*.md` for feature-level depth.

---

## 10. Glossary

| Term | Meaning |
|------|---------|
| Tenant | One PG operator’s isolated environment on ApnaSpace |
| Stay | A resident’s occupancy episode at a PG, tied to a bed |
| Paise | Integer money unit (1 INR = 100 paise) |
| MDR | Merchant discount rate charged by payment gateways |
| UTR | Unique transaction reference for bank transfers |
| OLTP | Online transaction processing (day-to-day API database) |
| Platform KYC | Verification tied to user, reusable across PGs on ApnaSpace |
