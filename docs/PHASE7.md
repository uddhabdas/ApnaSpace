# Phase 7 — Stay financial terms, rent & invoices

## Principle

Generic multi-tenant billing on **existing** models. No real PG/customer data is hard-coded.

All money is **integer paise**.

## Reused models (no duplicates)

- `Stay` — `rentPaise`, `depositPaise`, `rentPlanId`
- `RentPlan` — monthly templates
- `Deposit` — ledger row (`heldPaise` / refunds later)
- `Invoice` + `InvoiceItem` — DRAFT → ISSUED → OVERDUE / PAID / CANCELLED
- `TenantInvoiceSequence` — tenant-scoped numbering
- `TenantSettings.billingDay`, `paymentMandatoryBeforeCheckin`

**Not created:** `Lease`, `RentBill`, `BillingCycle`, `InvoiceLine`, `StayRentHistory`.

Rent-term changes use the existing **audit** system (`STAY_TERMS_UPDATED`).

## Billing rules

- Calendar monthly periods anchored on tenant `billingDay` (clamped 1–28).
- First period supports **proration** (`RENT_PRORATA`) from occupy date (check-in / allocation start / stay createdAt).
- Default first invoice: separate `RENT`/`RENT_PRORATA` + `DEPOSIT` line items on **one** invoice.
- Generate → **DRAFT** only.
- **OWNER/MANAGER** explicitly **issue**; ISSUED amounts/items are immutable (no item edit API).
- Numbers: `INV-{YYYYMM}-{seq}` via `TenantInvoiceSequence` (server-generated, tenant-scoped).
- Idempotent generate for same stay + period (`idempotencyKey`). Cancel clears the key so a new DRAFT can be regenerated.
- Historical ISSUED invoices never change when stay rent is updated.
- Overdue: worker BullMQ queue `billing` / job `mark-overdue` (+ staff `POST /billing/mark-overdue`).

## Lifecycle

After issue, when `paymentMandatoryBeforeCheckin`:

`BED_ALLOCATED` → `PAYMENT_PENDING` (agreement gate may still apply later).

Deposit row is created on **bed allocation** (and ensured again on first invoice generate).

## APIs

| Method | Path | Roles |
|--------|------|-------|
| GET/POST | `/rent-plans` | staff / owner+manager |
| PATCH | `/rent-plans/:id` | owner+manager |
| GET | `/stays/:id` | staff |
| PATCH | `/stays/:id/terms` | owner+manager |
| GET/POST | `/stays/:id/deposit` | staff / owner+manager |
| POST | `/stays/:id/invoices/generate` | owner+manager |
| GET | `/invoices` | staff |
| GET | `/invoices/:id` | staff + resident (own stay only) |
| POST | `/invoices/:id/issue` | owner+manager |
| POST | `/invoices/:id/cancel` | owner+manager |
| GET | `/residents/me/invoices` | resident |
| POST | `/billing/mark-overdue` | owner+manager |

## UI

- Owner/Manager: Invoices, Rent plans, stay terms + generate/issue on resident detail
- Resident: `/resident/invoices` (view-only)

## Out of scope (Phase 8+)

Payment gateways, recording successful payments, refunds, checkout settlement, WhatsApp/SMS, eSign.
