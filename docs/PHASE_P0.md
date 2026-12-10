# Phase P0 — Production integrations

Replace development stubs with live adapters selected by environment variables.

## Payments

| `PAYMENT_PROVIDER` | Adapter | Required env |
|--------------------|---------|--------------|
| `stub` | Local simulation | — |
| `razorpay` | Orders + webhooks + optional Route split | `PAYMENT_PROVIDER_KEY`, `PAYMENT_PROVIDER_SECRET`, `PAYMENT_WEBHOOK_SECRET`, optional `RAZORPAY_ROUTE_ACCOUNT_ID` |
| `cashfree` | PG orders + session | same key/secret pattern |
| `phonepe` | Pay page / UPI | `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX` |

Webhooks: `POST /webhooks/payments/:provider` (razorpay, cashfree, phonepe).

## Notifications

| Channel env | Values | Keys |
|-------------|--------|------|
| `WHATSAPP_PROVIDER` | `stub`, `gupshup` | `WHATSAPP_API_KEY`, `WHATSAPP_SOURCE_NUMBER` |
| `SMS_PROVIDER` | `stub`, `msg91` | `SMS_API_KEY`, `SMS_SENDER_ID`, `SMS_DLT_TEMPLATE_ID` |
| `EMAIL_PROVIDER` | `stub`, `resend` | `RESEND_API_KEY`, `EMAIL_FROM` |

## KYC

| `KYC_PROVIDER` | Adapter | Keys |
|----------------|---------|------|
| `stub` | Dev simulation | — |
| `digilocker` | Setu/DigiLocker sandbox or production base URL | `KYC_PROVIDER_KEY`, `KYC_PROVIDER_SECRET`, `DIGILOCKER_REDIRECT_URI` |

Start KYC returns `meta.redirectUrl` for resident OAuth handoff.

## Documents & compliance

- **S3 / R2:** `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, optional `S3_ENDPOINT`
- **Resident upload:** `POST /residents/me/documents/presign-upload` → upload to URL → `POST .../confirm`
- **Police verification export:** `GET /residents/:id/compliance/police-verification?format=json|html`
- **Rental agreement:** `POST /stays/:stayId/agreements/generate`, `POST /agreements/:id/esign/start`
- **eSign:** `ESIGN_PROVIDER=stub|digio`, `ESIGN_PROVIDER_KEY`, `ESIGN_API_SECRET`

## Demo guardrails (production)

- `OTP_DEV_BYPASS=false`, `DEMO_MODE=false`, `NEXT_PUBLIC_DEMO_MODE=false`
- Zod `loadEnv()` rejects bypass flags when `NODE_ENV=production`