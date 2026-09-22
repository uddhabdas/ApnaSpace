# ApnaSpace — Phase 10: Multi-Channel Notification & Communication Engine

## Overview

Phase 10 introduces the unified **Multi-Channel Notification & Communication Engine** for ApnaSpace.
The system is built on a **WhatsApp-first** communication model tailored for Indian student and working professional PGs, with seamless automated fallback to SMS, multi-channel support for Email, and automated background reminders for invoices and stay checkouts.

---

## Architectural Principles

1. **WhatsApp Primary with Automated Fallback**:
   - WhatsApp is the default communication channel for all operational and financial updates.
   - When WhatsApp delivery encounters an outage or is disabled, the router automatically falls back to SMS.
   - Email is supported for formal financial statements, monthly invoices, and final checkout settlements.
2. **Strict Non-Blocking Guarantees**:
   - Notification dispatch operations are strictly non-blocking. A failure in notification delivery or external provider outage will **never** roll back or fail a database transaction (payment recording, stay allocation, check-in, or checkout).
3. **Idempotency & Deduplication**:
   - High-volume automated events (such as rent reminders or invoice issuances) use deterministic composite idempotency keys (e.g. `reminder:inv:{invoiceId}:{stage}:{dueDate}`) to guarantee no resident is double-messaged.
4. **Tenant Isolation & RBAC**:
   - Notifications and communication settings are strictly tenant-isolated via composite indexes (`tenantId`, `idempotencyKey`) and tenant filters.
   - `PG_OWNER` and `PG_MANAGER` have access to notification logs and direct messaging. Only `PG_OWNER` can edit tenant channel settings. `RESIDENT` can only access their personal notification history.
5. **Stub-First & CI/CD Ready**:
   - `StubWhatsAppProvider`, `StubSmsProvider`, and `StubEmailProvider` allow full local development and CI/CD automated testing without requiring external credentials or incurring messaging costs.
6. **Data Privacy & Sanitization**:
   - Sensitive credentials, passwords, Aadhaar numbers, and raw provider secrets are explicitly sanitized before persisting notification metadata and logs.

---

## Data Model

### `NotificationChannel` Enum
- `WHATSAPP`
- `SMS`
- `EMAIL`
- `IN_APP`
- `PUSH`

### `NotificationStatus` Enum
- `PENDING`
- `QUEUED`
- `SENDING`
- `SENT`
- `DELIVERED`
- `FAILED`
- `CANCELLED`

### `Notification` Model
| Field | Type | Description |
|---|---|---|
| `id` | String (UUID) | Primary Key |
| `tenantId` | String | Tenant Scope FK |
| `residentId` | String? | Resident FK (Optional) |
| `channel` | NotificationChannel | Delivery channel |
| `type` | String | Notification event type |
| `status` | NotificationStatus | Current delivery state |
| `recipient` | String | Phone number or email |
| `subject` | String? | Subject (primarily for Email) |
| `body` | String | Rendered message text |
| `providerMessageId` | String? | Provider tracking identifier |
| `errorReason` | String? | Error description on failure |
| `retryCount` | Int | Retry counter (default 0) |
| `idempotencyKey` | String? | Unique per-tenant deduplication key |
| `metadata` | Json? | Sanitized variables and delivery payload |
| `sentAt` | DateTime? | Timestamp when sent successfully |
| `createdAt` | DateTime | Enqueue timestamp |
| `updatedAt` | DateTime | Update timestamp |

### `TenantNotificationSettings` Model
| Field | Type | Description |
|---|---|---|
| `id` | String (UUID) | Primary Key |
| `tenantId` | String | Unique Tenant FK |
| `whatsappEnabled` | Boolean | Toggle WhatsApp channel (default true) |
| `smsEnabled` | Boolean | Toggle SMS channel (default true) |
| `emailEnabled` | Boolean | Toggle Email channel (default true) |
| `rentReminderDays` | Int[] | Days before due date to remind (default [7, 3, 1]) |

---

## Supported Notification Types (21+ Events)

1. `RESIDENT_OTP`: Verification code for resident portal login.
2. `RESIDENT_WELCOME`: Onboarding welcome message with portal link.
3. `KYC_STARTED`: Notice when resident submits KYC for review.
4. `KYC_VERIFIED`: Confirmation when KYC is approved.
5. `KYC_FAILED`: Action required notice when KYC is rejected.
6. `BED_ALLOCATED`: Room and bed details, rent amount, and start date.
7. `INVOICE_GENERATED`: Invoice amount, billing period, and due date.
8. `PAYMENT_SUCCESS`: Payment confirmation and transaction ID.
9. `PAYMENT_FAILED`: Payment failure alert and retry link.
10. `RENT_DUE_REMINDER`: Friendly notice 7d, 3d, 1d prior to due date.
11. `RENT_DUE_TODAY`: Urgent notice on the day rent is due.
12. `RENT_OVERDUE`: Notice for unpaid invoice past due date.
13. `CHECKIN_READY`: Pre-arrival notification for assigned bed.
14. `CHECKIN_COMPLETED`: Post check-in welcome with Wi-Fi / portal info.
15. `CHECKOUT_REQUESTED`: Notice confirmation for planned departure.
16. `CHECKOUT_APPROVED`: Manager approval and exit inspection schedule.
17. `CHECKOUT_REJECTED`: Notice rejection reason and resolution steps.
18. `CHECKOUT_REMINDER`: Reminder 2 days prior to scheduled exit.
19. `CHECKOUT_COMPLETED`: Farewell note upon completed handover.
20. `FINAL_SETTLEMENT_AVAILABLE`: Deposit refund / deductions summary.
21. `RECEIPT_AVAILABLE`: Download link for payment receipt.
22. `DIRECT_MESSAGE`: Ad-hoc custom announcements by owner/manager.

---

## API Endpoints

| Method | Endpoint | Allowed Roles | Description |
|---|---|---|---|
| `GET` | `/notifications` | `PG_OWNER`, `PG_MANAGER`, `PG_STAFF` | Paginated list with channel/status filters |
| `GET` | `/notifications/settings` | `PG_OWNER`, `PG_MANAGER` | Get tenant notification settings |
| `PUT` | `/notifications/settings` | `PG_OWNER` | Update channel toggles and reminder schedule |
| `POST` | `/notifications/send` | `PG_OWNER`, `PG_MANAGER` | Send ad-hoc message to resident |
| `POST` | `/notifications/reminders/run` | `PG_OWNER`, `PG_MANAGER` | Trigger scheduled reminder sweep |
| `GET` | `/notifications/:id` | `PG_OWNER`, `PG_MANAGER`, `PG_STAFF` | Get notification details by ID |
| `GET` | `/resident/notifications` | `RESIDENT` | Resident portal personal notifications |

---

## Worker & Queue Setup

The worker process (`apps/worker/src/main.ts`) runs two BullMQ queues for notifications:
- **`notifications`**: Concurrent worker (`concurrency: 3`) processing `send-notification` jobs.
- **`notification-reminders`**: Periodic scheduler executing `sweep-scheduled-reminders` every hour to inspect unpaid invoices and upcoming checkouts.
