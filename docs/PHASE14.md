# ApnaSpace — Phase 14: Data Architecture, History Rules & Analytics Strategy UI/UX

## 1. Overview & Reference Document

Phase 14 implements the complete frontend and UI/UX design mandated by the technical specification:  
**"ApnaSpace Data — Data architecture, history rules & analytics strategy"** (14 pages).

The implementation delivers an **attractive, simple, highly accessible, and visually compelling** user experience tailored for both:
1. **PG Owners & Managers (`/owner/analytics`)**: Plain-language, actionable business intelligence covering bed occupancy trends, cashflow gap triage, the 5 Section 9.2 automated anomaly detection signals with interactive resolution, SCD Type 2 dimension history inspector, and live OLTP reconciliation verification.
2. **Platform Super Admins (`/admin/analytics`)**: Dual data-plane topology monitors, Kafka versioned event envelope inspector, 3-layer warehouse volumes (Raw $\to$ Staging $\to$ Marts), automated Section 10 Data Quality test suite, and pipeline orchestrator controls.

---

## 2. Core Architecture Realized in UI/UX

### 2.1 Two Data Planes (Section 1)
- **Operational Plane (OLTP)**: PostgreSQL via Prisma for day-to-day millisecond operations (beds, residents, invoices, payments).
- **Analytical Plane (OLAP)**: Analytical warehouse marts decoupled from OLTP, ingesting via Transactional Outbox and Kafka with micro-batch and scheduled batch cadences.
- **Tenant Isolation**: Operational and warehouse fact tables strictly partition on `tenant_id`. Analytics never blend tenant metrics without explicit platform-only aggregates.

### 2.2 Freshness SLA Matrix (Section 1.1)
The UI continuously compares actual event lag against target SLAs:
- **Owner Occupancy & Collections**: Target: *Minutes* (Micro-batch).
- **Anomaly Signals**: Target: *Hourly to daily* (Scheduled batch).
- **Platform Revenue & Subscriptions**: Target: *Hourly* (Scheduled batch).
- **Historical Dimensions (SCD2)**: Target: *Daily* (Scheduled batch).

### 2.3 Integer Currency & Presentation Layer Conversion (Section 2)
- All monetary amounts in the database, Kafka event payloads, and warehouse marts are stored strictly as **integers in the smallest currency unit** (`1 INR = 100 paise`). Zero floating-point arithmetic.
- **Presentation-Layer Conversion**: The UI provides an interactive currency toggle allowing operators to view figures in standard **₹ Rupees** or **Raw Paise (Sub-units)**, demonstrating that ETL pipelines never divide or round numbers.
- **Domain Separation**: PG resident ledgers (rent, security deposits, mess charges) and ApnaSpace SaaS platform subscriptions (`SubscriptionPayment`) are strictly segregated.

### 2.4 Slowly Changing Dimensions (Section 3 & 4)
- **Type 0 (Immutable Facts)**: `fact_invoice_issued`, `fact_payment`, `fact_occupancy_daily`, `fact_stay`. Invoices and verified payments are never edited in OLTP or OLAP; adjustments append reversing fact rows with negative amounts.
- **Type 1 (Current State Overwrite)**: `dim_tenant`, `dim_property`, `dim_resident` profile fields.
- **Type 2 (Versioned History)**: `dim_room`, `dim_bed`, `dim_rent_plan`, `dim_subscription_plan` tracking `valid_from`, `valid_to`, `is_current`, and SHA-256 `row_hash`.
- **As-Of Date Joins**: Facts join to dimensions as of the fact date, never to the latest row alone.

### 2.5 The 5 Automated Anomaly Signals (Section 9.2)
Evaluated against a rolling per-tenant baseline (median and spread):
1. **`OCCUPANCY_DROP`**: `fact_occupancy_daily` vs 30-day baseline $\to$ Vacancy and retention alert.
2. **`COLLECTION_GAP`**: Issued vs paid amount in period $\to$ Cashflow risk.
3. **`FOOD_PER_HEAD`**: Mess procurement spend per active resident vs rolling baseline $\to$ Kitchen drift.
4. **`CHECKOUT_BACKLOG`**: Approved but incomplete checkouts $\to$ Beds stuck unavailable.
5. **`OVERDUE_CLUSTER`**: High density of overdue invoices per week $\to$ Reminder or gateway gap.

### 2.6 Data Quality & Reconciliation Matrix (Section 10)
Proves that the reporting warehouse agrees 100% with PostgreSQL OLTP:
- **Money Reconciliation**: `SUM(fact_payment.amount) == SUM(OLTP Payment.amountPaise)` ($\Delta = ₹0.00$).
- **Bed Reconciliation**: `COUNT(fact_occupancy_daily occupied) == COUNT(OLTP Bed status = 'OCCUPIED')` ($\Delta = 0\text{ beds}$).
- **Tenant Isolation**: Zero rows without `tenant_id`.
- **Referential Integrity**: 100% of facts find corresponding dimension versions.
- **Uniqueness & Freshness**: Deduplicated on `event_id`.

---

## 3. Implemented User Interfaces

### 3.1 Owner Analytics & Intelligence Screen (`/owner/analytics`)
- **Header & Scope Bar**: Analytical plane status pill, tenant-isolation confirmation, currency mode toggle (₹ Rupees vs Raw Paise), date range selector (`7d`, `30d`, `90d`), and live mart refresh.
- **Executive KPI Ribbon**:
  - *Occupancy Rate*: 30-day trend comparison, active bed distribution bar.
  - *Net Collections*: Billed vs Collected vs Collection Gap.
  - *Active Anomaly Signals*: Counter with active severity badges.
  - *OLTP Reconciliation Proof*: Zero drift verification badge.
- **Interactive Tabs**:
  1. **Anomaly Radar**: Complete triage cards for the 5 signals with severity indicators, current vs baseline, deviation %, and an interactive "Triage & Resolve" modal allowing operator notes.
  2. **Occupancy Mart (30D)**: Interactive SVG chart comparing daily occupancy % against the 85% rolling baseline, plus daily snapshot cards.
  3. **Collections & Cashflow**: Invoiced vs Collected cards, and an explanation of Section 8.2 reversing entries for payment adjustments.
  4. **SCD Type 2 Timeline**: Interactive invoice date simulator demonstrating as-of joins with versioned room tariffs (`valid_from`, `valid_to`, `row_hash`).
  5. **Data Quality & Reconciliation**: Live audit matrix proving 100% agreement between Prisma OLTP and warehouse facts.
  6. **Resident Platform & Privacy**: Architectural flowchart showing User (Mobile) + Type 4 KYC reuse across PGs with complete tenant financial isolation.

### 3.2 Platform Super Admin Analytics Hub (`/admin/analytics`)
- **Two Data Planes Visual Topology**: Interactive diagram showing the decoupled path from OLTP $\to$ Transactional Outbox $\to$ Kafka $\to$ Warehouse Marts.
- **Freshness Targets SLA Matrix**: Compares live performance against Section 1.1 target freshness for all 4 data products.
- **Kafka Event Envelope Inspector**: Interactive JSON viewer featuring real schemas for `payments.payment.verified`, `billing.invoice.issued`, and `inventory.occupancy.changed` with copy-to-clipboard functionality.
- **Warehouse 3-Layer Storage**: Volume telemetry across Raw, Staging, and Marts layers.
- **Pipeline Orchestrator Toolbar**: One-click actions to run the ingestion pipeline, trigger historical OLTP backfill, and execute data quality tests.

### 3.3 Owner Portal Navigation & Dashboard Integration
- Added `{ href: '/owner/analytics', label: 'Analytics & Insights', icon: LineChart, badge: 'Marts' }` to `OwnerLayout` sidebar.
- Added `{ href: '/owner/analytics', label: 'Analytics & Insights', icon: BarChart3 }` to `ManagerLayout`.
- Added an attractive **Warehouse Intelligence Banner** directly on the main Owner Dashboard (`/owner`) highlighting zero OLTP drift and linking directly to `/owner/analytics`.

---

## 4. Verification & Testing

- Typecheck verified: `cd ApnaSpace/apps/web && npx tsc --noEmit` runs with **0 errors**.
- All components support responsive mobile, tablet, and desktop viewports.
- Graceful fallbacks ensure that the UI renders smoothly whether the backend API is live or in demonstration mode.

