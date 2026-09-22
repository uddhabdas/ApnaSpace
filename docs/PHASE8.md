# Phase 8: Payment & Collection Layer

## 1. Architecture Overview

Phase 8 implements the financial collection layer for ApnaSpace, seamlessly connecting to Phase 7's invoicing system. It provides an end-to-end payment lifecycle for both online payments (via payment providers) and offline/manual payments (recorded by managers and owners), with robust concurrency controls, overpayment prevention, sequential receipt generation, and tenant isolation.

```
Resident / PG Manager
        ↓
Invoice ISSUED / PARTIALLY_PAID / OVERDUE
        ↓
Initiate Payment / Record Offline Payment
        ↓
Payment Created (Integer Paise, PENDING / SUCCESS)
        ↓
Gateway / Offline Method (ONLINE, UPI, CASH, BANK_TRANSFER, OTHER)
        ↓
Payment Status Transition (SUCCESS / FAILED / EXPIRED / CANCELLED)
        ↓
Safe Allocation Transaction (Lock Invoice FOR UPDATE, Calculate Net Paid)
        ↓
Invoice Recalculated:
  - 0 paid: ISSUED (or OVERDUE)
  - 0 < paid < total: PARTIALLY_PAID
  - paid >= total: PAID → Advances Resident to READY_FOR_CHECKIN
        ↓
Receipt Generated (RCPT-YYYYMM-XXXXX sequence)
```

---

## 2. Reused Data Models

Phase 8 reuses existing schema definitions in `packages/database/prisma/schema.prisma` without duplicate transaction tables:

1. **`Payment`**:
   - Stores payment amounts strictly in integer paise (`amountPaise: Int`).
   - Links to `Invoice` (`invoiceId`), `Resident` (`residentId`), and `Tenant` (`tenantId`).
   - Tracks provider references: `providerPaymentId`, `providerOrderId`, `providerEventId`, `idempotencyKey`, and `gatewayMetadata`.
2. **`PaymentTransaction`**:
   - Provider-level audit and event history with unique constraints on `providerEventId` to guarantee webhook idempotency.
3. **`Refund`**:
   - Foundation record linked to `paymentId`, tracking amount, reason, and status.
4. **`TenantReceiptSequence`**:
   - Per-tenant atomic counter for gapless, formatted receipt numbering.
5. **`Receipt`**:
   - Sequential receipt records with `number` format `RCPT-YYYYMM-XXXXX`, storing `amountPaise`, `paymentDate`, `method`, `invoiceId`, `residentId`, and `propertyId`.

---

## 3. Payment Provider Abstraction

Payment providers are decoupled from domain logic using the `PaymentProvider` interface:

```typescript
export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult>;
  verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean>;
  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent;
  simulateResult?(providerPaymentId: string, outcome: 'SUCCESS' | 'FAILED' | 'EXPIRED', failureReason?: string): Promise<void>;
}
```

- **Environment Variable**: `PAYMENT_PROVIDER=stub` (default).
- **Stub Implementation**: `StubPaymentProvider` allows full end-to-end testing, webhook simulation, and outcome verification in CI/CD without external credentials.
- **Pluggable Architecture**: Future gateways (e.g. `PAYMENT_PROVIDER=razorpay` or `PAYMENT_PROVIDER=cashfree`) plug into `payments.module.ts` via factory provider without modifying core business rules.

---

## 4. Payment Lifecycle State Machine

The payment lifecycle is governed by the `PaymentStatus` state machine:

```
[CREATED] → [PENDING / INITIATED]
                    ↓
   ┌────────────────┼────────────────┐
   ↓                ↓                ↓
[SUCCESS]        [FAILED]        [EXPIRED]
   ↓
[REFUNDED / PARTIALLY_REFUNDED]
```

- **Client Trust Rule**: Clients can NEVER send `status=SUCCESS`. Only authenticated backend webhooks, provider callbacks, or authorized staff (via manual payment recording) can mark a payment as successful.

---

## 5. Online Payment Flow

1. **Initiation**:
   - `POST /residents/me/invoices/:invoiceId/payments`
   - Validates invoice belongs to resident and current tenant.
   - Verifies invoice status is `ISSUED`, `PARTIALLY_PAID`, or `OVERDUE`.
   - Rejects if invoice is already fully paid.
   - Enforces amount within remaining balance (`1 <= amountPaise <= invoice.totalPaise - invoice.paidPaise`).
   - Prevents duplicate pending payments within active window.
2. **Gateway Processing**:
   - Provider generates `providerPaymentId` and `gatewayPayload`.
   - Resident completes transaction at provider checkout.

---

## 6. Webhook Processing & Idempotency

- Endpoint: `POST /payments/webhooks/:provider`
- **Signature Verification**: Verified before reading event contents. If signature fails, returns HTTP 400 Bad Request.
- **Idempotency**: Checked against `PaymentTransaction.providerEventId` (unique constraint). If event was already processed, returns `{ success: true, idempotent: true }` immediately.
- **Multi-Tenant Context**: Payment is located by `providerPaymentId`, and processing executes inside `TenantContext.run({ tenantId: payment.tenantId }, ...)`.
- **Database Transaction**: Updates payment status, creates transaction entry, updates invoice paid amount, generates receipt, and emits audit event atomically.

---

## 7. Partial Payments & Allocation Safety

- **Multiple Payments**: Multiple partial payments can be applied to a single invoice.
- **Status Progression**:
  - `paid == 0`: `ISSUED` (or `OVERDUE`)
  - `0 < paid < total`: `PARTIALLY_PAID`
  - `paid >= total`: `PAID`
- **Concurrency & Overpayment Prevention**:
  - `allocateInvoicePayment` and `handleProviderSuccess` execute with `SELECT ... FROM invoices WHERE id = :invoiceId FOR UPDATE`.
  - Calculates net remaining balance: `invoice.totalPaise - sum(SUCCESS payments)`.
  - Rejects payments that would exceed remaining invoice balance.
  - Caps invoice `paidPaise = Math.min(newPaid, totalPaise)`.

---

## 8. Offline & Manual Payments

- **Endpoint**: `POST /payments/manual` (restricted to `PG_OWNER` and `PG_MANAGER`).
- **Fields**: `invoiceId`, `amountPaise`, `method` (`CASH`, `UPI`, `BANK_TRANSFER`, `OTHER`), `reference`, `receivedAt`, `notes`.
- **Integrity**: Directly creates a `Payment` record with `provider = MANUAL` and `status = SUCCESS`, allocates to invoice, generates a receipt, and records audit logs containing operator user ID and role. Arbitrary invoices cannot be marked paid without a payment record.

---

## 9. Sequential Receipts

- Generated upon every successful payment (online or manual).
- Number format: `RCPT-YYYYMM-XXXXX` (e.g. `RCPT-202610-00001`) via atomic counter in `TenantReceiptSequence`.
- Stores `amountPaise`, `method`, `paymentDate`, `invoiceId`, `residentId`, `propertyId`.
- Available to residents via `GET /residents/me/payments/:id/receipt` and staff via `GET /payments/:id/receipt`.

---

## 10. Refund Foundation

- Minimal refund model foundation:
  - `POST /refunds` (restricted to `PG_OWNER`).
  - Validates `amountPaise <= payment.amountPaise - existingRefunds`.
  - Creates `Refund` record and transitions payment status to `REFUNDED` or `PARTIALLY_REFUNDED`.
  - Full automated checkout settlement deferred to checkout phase.

---

## 11. Tenant Isolation & RBAC

- **Tenant Isolation**: All database queries are scoped to the active tenant via `PrismaService` tenant extension and `TenantContext.requireTenantId()`. Tenant A cannot view, pay, or download receipts for Tenant B.
- **RBAC Matrix**:
  | Action | RESIDENT | PG_STAFF | PG_MANAGER | PG_OWNER | SUPER_ADMIN |
  |---|---|---|---|---|---|
  | View Own Payments & Receipts | Yes | - | - | - | - |
  | Initiate Online Payment | Yes | - | - | - | - |
  | View Tenant Payments & Stats | - | Read-only | Yes | Yes | Yes |
  | Record Manual Payment | - | - | Yes | Yes | Yes |
  | Issue Refund | - | - | - | Yes | Yes |

---

## 12. Audit Logging

Every key lifecycle event is audited using `AuditService`:
- `PAYMENT_CREATED`
- `PAYMENT_INITIATED`
- `PAYMENT_SUCCEEDED`
- `PAYMENT_FAILED`
- `PAYMENT_EXPIRED`
- `MANUAL_PAYMENT_RECORDED`
- `PAYMENT_REFUND_CREATED`
- `RECEIPT_GENERATED`
- `RESIDENT_LIFECYCLE_CHANGED` (when invoice settlement triggers `READY_FOR_CHECKIN`)

Sensitive details (passwords, tokens, CVV, PINs) are scrubbed and never stored.

---

## 13. UI Implementation

1. **Resident UI (`/resident/invoices`)**:
   - Interactive breakdown of Total, Paid, and Remaining balance.
   - Status badge indicator (`ISSUED`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`).
   - "Pay ₹{remaining}" and custom amount input.
   - Integrated Stub Payment Simulator (`Success`, `Fail`, `Expire`).
   - Itemized invoice charges and payment history table.
   - Official printable Payment Receipt modal.
2. **Owner / Manager UI (`/owner/payments` & `/manager/payments`)**:
   - Real-time KPI metrics cards: Total Collected, Pending Amount, Failed Amount, Overdue Amount, Partial Invoices Count.
   - Filter bar: Status, Payment Method, Date Range, Search (resident, invoice, reference).
   - Detailed payments ledger table.
   - "Record Offline Payment" modal with full validation.
   - Official Payment Receipt modal.
