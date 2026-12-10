# Phase P2 — Growth, compliance, resident experience

## Lead-to-bed funnel

- Public `POST /public/pgs/:slug/leads` persists `Lead` + legacy `Enquiry`.
- `POST /public/pgs/:slug/token-reserve` creates `TOKEN_PENDING` lead with configurable `tokenBookingAmountPaise` on `tenant_settings`.
- Owner UI: `/owner/leads` — status pipeline, visit scheduling API, manual token-paid confirmation.

## Community

- `CommunityPost` + poll votes (`CommunityPollVote`).
- `GET/POST /community/posts`, resident `POST /community/posts/:id/vote`.
- Resident UI: `/resident/community` live feed.

## GST & accounting exports

- Tenant billing settings: `GET/PATCH /settings/billing` (`gstin`, `legalName`, SAC, GST bps, token amount).
- `GET /exports/gst-invoices.csv` and `GET /exports/tally-payments.csv` with `from` / `to` query params.
- Owner UI: `/owner/exports`.

## PWA push

- Service worker: `apps/web/public/pwa-sw.js`, registration via `PwaRegister`.
- `POST /push/subscribe`, `GET /push/vapid-public-key` (set `VAPID_PUBLIC_KEY` in API env).

Migration: `20241210160000_phase_p2_p3_growth`.