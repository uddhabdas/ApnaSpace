# Prioritized Upgrade & Feature Roadmap

Tracking document for ApnaSpace go-live and growth work. Status reflects `main` after P2/P3 growth and observability work.

**Legend:** Done · In progress · Planned

---

## P0 — Production go-live blockers (replace stubs)

| Item | Status | Notes |
|------|--------|-------|
| Live payment gateway adapters (Razorpay / Cashfree / PhonePe) | **Done** | `createPaymentProvider()` — set `PAYMENT_PROVIDER` + keys; signed webhooks |
| Real notification channels (WhatsApp, SMS, Email) | **Done** | Gupshup + MSG91 + Resend (env-selectable); stubs remain default for local |
| Real eKYC, document storage & police verification export | **Done** | DigiLocker, S3 presign, police export, rental agreement + Digio eSign — [PHASE_P0.md](./PHASE_P0.md) |
| Demo-mode guardrails | **Done** | `DEMO_MODE` / `NEXT_PUBLIC_DEMO_MODE`; production blocks OTP bypass; demo CTAs hidden when disabled |

---

## P1 — Daily PG operations

| Item | Status | Notes |
|------|--------|-------|
| Owner & manager maintenance / complaints desk | **Done** | `/owner/maintenance`, `/manager/maintenance`; API `GET/PATCH /complaints` |
| Mess / food & kitchen operations | **Done** | Menus, attendance, procurement, resident opt-in — [PHASE_P1.md](./PHASE_P1.md) |
| Utility sub-metering & property P&L | **Done** | `utility-readings` + `property-pl/summary` |
| Staff RBAC & visitor log / gate pass | **Done** | `/staff`, visitor QR pass + check-in/out |

---

## P2 — Growth, compliance, resident experience

| Item | Status | Notes |
|------|--------|-------|
| Lead-to-bed booking funnel | **Done** | Public lead + token reserve APIs; `/owner/leads` — [PHASE_P2.md](./PHASE_P2.md) |
| Interactive resident community | **Done** | Posts, polls, resident feed |
| GST & accounting exports | **Done** | Billing settings + CSV exports; `/owner/exports` |
| PWA push notifications | **Done** | Service worker + push subscribe API (`VAPID_PUBLIC_KEY`) |

---

## P3 — Scale, quality, observability

| Item | Status | Notes |
|------|--------|-------|
| Playwright E2E + k6 load tests | **Done** | `apps/web/e2e`, `scripts/load/api-health.js` — [PHASE_P3.md](./PHASE_P3.md) |
| Sentry, OpenTelemetry, BullMQ alerts | **Done** | Sentry in API bootstrap; readiness includes BullMQ queue depth |

---

## Related docs

- [ApnaSpace-Project-Blueprint.md](./ApnaSpace-Project-Blueprint.md)
- [ApnaSpace-Data.md](./ApnaSpace-Data.md)
- [PHASE14.md](./PHASE14.md) — data architecture / warehouse ingest