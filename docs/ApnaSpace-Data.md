# ApnaSpace Data

Data architecture, history rules, and analytics strategy for ApnaSpace. This document is separate from the product blueprint. It is **for the development team**: **what is stored where**, **how updates affect history**, **how we will build reporting**, and **what we are planning** next.

---

## What we are planning

This section states our direction in plain terms; the rest of the document is the technical reference we will implement against.

| Area | Today (OLTP) | What we are planning |
|------|----------------|----------------------|
| **Live operations** | PostgreSQL via Prisma; tenant-scoped APIs | Keep as system of record; no SCD Type 2 on hot OLTP tables for all columns |
| **History & audit** | Immutable issued invoices; Type 1 current fields; Type 4 allocations, KYC, `AuditLog` | Optional `StayTermsHistory` if product needs a rent timeline without parsing audit |
| **Event stream** | In-process / worker jobs where needed | **Apache Kafka** for domain events (`billing.invoice.issued`, `payments.payment.verified`, etc.) as we split services |
| **Analytics** | Live screens (occupancy, invoices, payments) | **Warehouse** with `dim_*` / `fact_*` models, **SCD Type 2** on selected dimensions, append-only facts, tenant-partitioned ETL |
| **Ingest** | N/A | Kafka consumers + optional nightly **CDC** from PostgreSQL; hourly/daily chunk jobs for owner anomaly signals |
| **Cross-PG resident** | Platform `User` + KYC reuse; financial data stays per tenant | Same rules in warehouse: facts always carry `tenant_id`; no cross-PG leakage in owner dashboards |
| **Money** | Integer **paise** everywhere in schema | Same in facts; PG ledgers vs `SubscriptionPayment` facts stay separate in reports |

We will **not** turn the operational database into a heavy OLAP engine. We will **freeze** issued invoices and verified payments in OLTP, **version** descriptive attributes in the warehouse where “as-of date” joins matter, and **present** owner analytics only inside each PG’s `tenantId`.

```mermaid
flowchart LR
  subgraph now [What we run now]
    API[NestJS API and Worker]
    PG[(PostgreSQL OLTP)]
    API --> PG
  end

  subgraph plan [What we are building]
    K[Apache Kafka]
    ING[Ingest and chunk jobs]
    WH[(Warehouse dim and fact)]
    DASH[Owner and platform analytics]
    PG -->|CDC or events| K --> ING --> WH --> DASH
  end
```

---

## 1. Two data planes

| Plane | Store | Purpose | Latency |
|-------|--------|---------|---------|
| **Operational (OLTP)** | PostgreSQL via Prisma | Day-to-day PG operations: beds, residents, invoices, payments | Milliseconds |
| **Analytical (OLAP)** | Warehouse or column store (target) | Owner dashboards, occupancy trends, anomaly flags, platform KPIs | Minutes to hours |

Operational data is **tenant-scoped** (`tenantId` on PG-owned rows). Platform identity (user, cross-PG KYC) spans tenants under controlled rules. Analytics must **never** blend tenant metrics without explicit platform-only aggregates.

```mermaid
flowchart LR
  subgraph oltp [Operational PostgreSQL]
    APP[NestJS API Worker]
    APP --> PG[(PostgreSQL)]
  end

  subgraph stream [Event stream target]
    K[Apache Kafka]
  end

  subgraph olap [Analytics target]
    ING[Ingest and chunk jobs]
    WH[(Warehouse)]
    PG -->|CDC or events| K
    K --> ING --> WH
  end
```

---

## 2. Money and units

- All monetary amounts in **integer paise** (1 INR = 100 paise).
- **PG money** (resident rent, deposit, mess charges): `Invoice`, `Payment`, `Receipt`, `Deposit` — belongs to the PG tenant.
- **Platform money** (ApnaSpace SaaS): `Subscription`, `SubscriptionInvoice`, `SubscriptionPayment` — separate tables; never mixed with resident ledgers in reports without a clear label.

---

## 3. History patterns (OLTP)

ApnaSpace does not label tables “SCD Type 2” in code. Behavior matches standard dimensional patterns:

### 3.1 Immutable facts (Type 0)

Once a business milestone is reached, **do not overwrite** financial or legal snapshots.

| Data | Rule |
|------|------|
| **Invoice + InvoiceItem** after **ISSUED** | Amounts and lines fixed; cancel creates new state, does not edit issued lines |
| **Payment**, **Receipt** | Append financial facts; allocation to invoice is auditable |
| **CheckInEvent**, **CheckOutEvent** | Point-in-time records |
| **FinalSettlement** | Checkout snapshot; numbers for dispute and reporting at exit |

Rent increases on `Stay` do **not** change past issued invoices. History for billing is the **invoice series**, not the stay row alone.

### 3.2 Current state overwrite (SCD Type 1)

One row per entity; updates replace the previous value. Acceptable when only **today’s operations** need the value.

| Data | Examples |
|------|----------|
| **ResidentProfile** | Name, email, photo |
| **Stay.rentPaise / depositPaise** | Current terms for **future** invoice generation |
| **Bed.status** | AVAILABLE, OCCUPIED, etc. |
| **Room.monthlyRentPaise** | Default for new allocations |
| **Resident.lifecycleStatus** | Single current FSM state |
| **TenantSettings** | Billing day, payment mode flags, KYC mandatory |

Corrections (typos) use Type 1. Sensitive changes should still write **AuditLog**.

### 3.3 History in separate rows (Type 4)

Current state may live on one table; **timeline** lives in append-only or close-dated rows.

| Data | Mechanism |
|------|-----------|
| **Bed occupancy** | `Allocation`: `startsAt`, `endsAt` (null = active) |
| **KYC** | New `ResidentKyc` row per attempt; verified status from latest valid attempt |
| **Audit** | `AuditLog`: action, entity, JSON metadata |
| **Stay terms (optional future)** | `StayTermsHistory`: `effective_from`, `effective_to` — only if UI needs timeline without parsing audit |

### 3.4 When to add `StayTermsHistory`

Not required for correctness today: **AuditLog** + **issued invoices** already preserve rent at billing time. Add a dedicated table if owners need a structured rent-change timeline in the product. Pattern: on terms update, close previous history row, insert new row, update `Stay` for fast reads.

---

## 4. Slowly changing dimensions (warehouse)

SCD applies mainly to the **analytics warehouse**, not to every OLTP table.

| SCD type | Meaning | ApnaSpace use |
|----------|---------|----------------|
| **Type 1** | Overwrite dimension row | PG display name typo fixes; current bed label in “as of now” reports |
| **Type 2** | New row per version; `valid_from`, `valid_to`, `is_current` | Room default rent, rent plan amounts, subscription plan tier when historical reports must be correct |
| **Type 3** | Current + one previous column | Rare; avoid unless a specific report needs only last change |
| **Type 4** | History table (OLTP already uses this) | ETL can mirror `Allocation`, `AuditLog`, KYC attempts into staging |
| **Type 0** | Never change | Fact tables: invoice issued, payment verified, daily occupancy snapshot |

**Do not** implement SCD Type 2 on hot OLTP tables (e.g. `Bed`, `Stay`) for all columns—it complicates APIs and transactions. Build **SCD2 dimensions in the warehouse** from OLTP changes, Kafka events, and audit.

### 4.1 Recommended warehouse dimensions

| Dimension | SCD strategy | Notes |
|-----------|--------------|-------|
| `dim_tenant` | Mostly Type 1 | Type 2 only if legal name changes matter for compliance reports |
| `dim_property`, `dim_building`, `dim_floor` | Type 1 | Structural renames uncommon |
| `dim_room`, `dim_bed` | **Type 2** if default rent or room number changes affect historical KPIs | Join facts to dim **as of fact date** |
| `dim_rent_plan` | **Type 2** in DW | OLTP plan row may update; DW tracks versions |
| `dim_resident` (per tenant) | Type 1 profile | Platform `User` separate |
| `dim_user_kyc` | Type 2 or Type 4 snapshot | DigiLocker verified/expired over time |
| `dim_subscription_plan` | **Type 2** | MRR/ARR and entitlement history |
| `dim_date` | Fixed | Standard date spine |

### 4.2 Recommended warehouse facts

| Fact | Grain | Source |
|------|-------|--------|
| `fact_invoice_issued` | One row per issued invoice | OLTP `Invoice` + items |
| `fact_payment` | One row per verified payment | OLTP `Payment` SUCCESS |
| `fact_occupancy_daily` | tenant × property × bed × date | Allocations + bed status snapshot job |
| `fact_stay` | One row per stay episode | `Stay` + checkout |
| `fact_mess_charge` (future) | tenant × resident × day | Mess module |
| `fact_platform_subscription_payment` | One row per SaaS payment | `SubscriptionPayment` |

Facts are **append-only**. Corrections use reversing entries or status flags, not silent updates to past fact rows.

---

## 5. Cross-PG resident data

| Data | On leave PG A | On join PG B |
|------|----------------|--------------|
| Stays, invoices, payments at A | **Retained** under tenant A | Not moved |
| `User` (mobile) | Same platform user | Same |
| KYC (platform) | **Retained** | Reused if still valid; no repeat DigiLocker if policy allows |
| New `Resident` row | — | New tenant B scope |

**No hard delete** of financial or stay history when a resident moves. Analytics for PG A still join only tenant A facts.

```mermaid
flowchart TB
  U[User platform identity]
  U --> KYC[KYC history Type 4]
  U --> RA[Resident tenant A]
  U --> RB[Resident tenant B]
  RA --> SA[Stays invoices at A]
  RB --> SB[Stays invoices at B]
```

---

## 6. Event stream (Kafka) — target

Domain events feed analytics ingest and decouple microservices. Examples:

| Topic (illustrative) | Payload intent |
|----------------------|----------------|
| `billing.invoice.issued` | tenantId, invoiceId, stayId, totalPaise, period |
| `payments.payment.verified` | tenantId, paymentId, invoiceId, amountPaise, method |
| `stay.checkout.completed` | tenantId, stayId, bedId, settlementId |
| `inventory.occupancy.changed` | tenantId, bedId, status, timestamp |
| `resident.lifecycle.changed` | tenantId, residentId, from, to |
| `mess.charge.posted` (future) | tenantId, amount, headcount date |

Consumers: notification service, analytics ingest, (future) mess billing. **Idempotency keys** on OLTP side should align with event keys where duplicates would hurt.

---

## 7. Analytics pipeline (target)

1. **Capture** — Kafka events and/or nightly CDC from PostgreSQL (tenant-filtered exports).
2. **Chunk** — Hourly/daily jobs aggregate by tenant (occupancy, collections, mess spend per resident).
3. **Load** — Facts append; dimensions upsert with **SCD2 merge** where configured.
4. **Detect** — Rules vs rolling baseline (occupancy drop, food cost per head spike, overdue cluster).
5. **Present** — Owner dashboards; platform admin sees cross-tenant only in `/admin` aggregates.

All owner-facing metrics are **filtered by `tenantId`**. Platform revenue uses **subscription payment facts only**, not resident rent.

### 7.1 Example anomaly signals

| Signal | Inputs | Intent |
|--------|--------|--------|
| Occupancy drop | `fact_occupancy_daily` vs 30-day baseline | Vacancy or retention issue |
| Collection gap | Issued vs paid paise in period | Cash flow risk |
| Food per head | Mess spend / active residents vs baseline | Kitchen cost drift |
| Checkout backlog | Approved but incomplete checkouts | Beds stuck unavailable |

---

## 8. OLTP entity map (reference)

| Domain | Primary tables |
|--------|----------------|
| Tenancy | `Tenant`, `TenantDomain`, `TenantSettings`, `TenantFeature`, `TenantBranding` |
| Identity | `User`, `TenantMembership`, `RefreshToken` |
| Property | `Property`, `Building`, `Floor`, `Room`, `Bed`, `RoomType`, `Amenity` |
| Resident | `Resident`, `ResidentProfile`, `EmergencyContact`, `ResidentDocument`, `ResidentKyc` |
| Stay | `Stay`, `Allocation`, `CheckInEvent`, `CheckOutEvent`, `CheckoutRequest`, `FinalSettlement` |
| PG billing | `RentPlan`, `Invoice`, `InvoiceItem`, `Deposit`, `TenantInvoiceSequence` |
| PG payments | `Payment`, `PaymentTransaction`, `Receipt`, `Refund`, `TenantReceiptSequence` |
| SaaS | `SubscriptionPlan`, `Subscription`, `SubscriptionInvoice`, `SubscriptionPayment`, `Coupon` |
| Comms | `Notification`, `TenantNotificationSettings`, templates |
| Discovery | `TenantPublicProfile`, `PublicListing`, `Enquiry` |
| Governance | `AuditLog`, `IdempotencyKey` |
| Future schema | `Complaint`, `MessCharge`, `MealAttendance`, `InventoryItem`, `Agreement`, etc. |

Tenant-scoped models are listed in `packages/database/src/tenant-models.ts`.

---

## 9. Data quality and isolation rules

1. Every PG-scoped query includes **`tenantId`** from context, not from client body alone.
2. Residents read only their stays and invoices; cross-resident reads are forbidden.
3. Public discovery exposes **no** resident PII; masked or aggregated only.
4. KYC: store provider reference and status; **no full Aadhaar** in application tables.
5. Bank transfer payments stay **pending** until staff verification; do not mark invoice paid without audit trail.
6. Warehouse ETL must **partition by tenant**; no shared “resident dimension” that leaks across PGs without `tenant_id` on the fact grain.

---

## 10. Implementation checklist

| Item | OLTP | Warehouse |
|------|------|-----------|
| Issued invoice immutability | Enforced in API | Facts from issue event only |
| Rent change history | AuditLog (+ optional StayTermsHistory) | SCD2 `dim_room` / stay terms bridge |
| Bed timeline | Allocation endsAt | `fact_occupancy_daily` |
| KYC reuse across PGs | User + KYC rows | `dim_user_kyc` as-of join |
| Owner anomaly UI | N/A | Pipeline + WH |
| Kafka | Target | Consumers for ingest |

---

## 11. Glossary

| Term | Definition |
|------|------------|
| OLTP | Online transaction processing; live PostgreSQL |
| OLAP | Analytical processing; warehouse aggregates |
| SCD | Slowly changing dimension; how attribute history is kept in reporting |
| Type 0 fact | Immutable business event row |
| Grain | What one row in a fact table represents |
| As-of date | Report date used to join Type 2 dimensions |
| CDC | Change data capture from database to analytics |

---

## Related documents

- [ApnaSpace-Project-Blueprint.md](./ApnaSpace-Project-Blueprint.md) — product and system architecture  
- [CHANGELOG.md](../CHANGELOG.md) — shipped features  
- `docs/PHASE*.md` — feature-level behavior  
- `packages/database/prisma/schema.prisma` — source of truth for OLTP schema  
