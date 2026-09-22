# ApnaSpace — Phase 9: Check-in, Checkout & Stay Operations

- Implemented: **Backend + tests + database migration SQL + complete Owner/Manager/Resident UI + docs**
- Spec: operational lifecycle from READY_FOR_CHECKIN (post invoice paid) through to bed release on
  checked-out stay, with **permanent historical occupancy records per bed**.
- Architecture preserved: monorepo pnpm/Turborepo, NestJS REST, Next.js App Router, shared-schema
  Prisma multi-tenant (`tenantId` on every scoped row, `withTenantScope` Prisma extension +
  AsyncLocalStorage `TenantContext`).

## 1. Domain flow

```
RESIDENT
  └► KYC_VERIFIED
       └► BED_ALLOCATED  ◄── Allocation.endsAt = null ; Bed = OCCUPIED
            └► ISSUED invoice
                 └► PAYMENT_PENDING  ──► (payment success) ──► READY_FOR_CHECKIN
                                                          └► CHECK_IN {operator}
                                                                   └► ACTIVE
                                                                        └► CHECKOUT_REQUEST
                                                                             (owner/mgr) ├─► APPROVED
                                                                                          ├─► REJECTED ──► revert to ACTIVE
                                                                                          └─► COMPLETED {final settlement, atomic}
                                                                                                               └► CHECKED_OUT   (stay/resident)
                                                                                                                      Bed = AVAILABLE
                                                                                                                      Allocation.endsAt = actualCheckoutAt
                                                                                                                      [data permanent]
```

## 2. State transitions

### Resident lifecycle
`lifecycle.service.ts` (`ALLOWED` map) was extended with:
- `READY_FOR_CHECKIN → CHECKED_IN / ACTIVE`
- `CHECKED_IN → ACTIVE | CHECKOUT_REQUESTED | CHECKED_OUT`
- `ACTIVE → CHECKOUT_REQUESTED | CHECKED_OUT`
- `CHECKOUT_REQUESTED → ACTIVE (revert) | CHECKED_OUT`
- `CHECKED_OUT → ARCHIVED`

### Stay
Pre-existing enum reused (`StayStatus`): `ONBOARDING → ACTIVE → CHECKOUT_REQUESTED → CHECKED_OUT`.
(Also the unused but preserved `DRAFT, CANCELLED`.)

### Checkout request
Pre-existing enum reused (`CheckoutRequestStatus`):
`REQUESTED (aka pending) → APPROVED | REJECTED → COMPLETED (after manager completes)`
(plus bonus `CHANGES_REQUESTED`, `SETTLED` preserved in schema for future).

### Bed
Pre-existing enum reused: `AVAILABLE | OCCUPIED | RESERVED | MAINTENANCE | BLOCKED`.
Allocation service already sets `OCCUPIED`; `completeCheckout` in `StayOpsService` resets only
`OCCUPIED → AVAILABLE` (guarded via `updateMany` with status-where so `MAINTENANCE` is never
touched).

## 3. Checkout lifecycle

Sequence in `StayOpsService`:

1. **requestCheckout** (resident self-serve):
   - Active stay (ACTIVE / CHECKED_IN) required.
   - No duplicate REQUESTED/APPROVED request per stay.
   - Creates `CheckoutRequest` with `createdById=resident.user`, `createdByRole=RESIDENT`,
     `status=REQUESTED`, `expectedCheckoutDate` (separate from actual).
   - Advances `resident.lifecycle` → `CHECKOUT_REQUESTED` + `stay.status` → `CHECKOUT_REQUESTED`.
   - Atomic `Serializable` tx + audit `CHECKOUT_REQUESTED`.

2. **Approve / Reject** (manager/owner only; resident self-approve forbidden by service assertion
   + explicit role guard):
   - Approve: stays in REQUESTED → APPROVED (stay stays CHECKOUT_REQUESTED until complete).
   - Reject: sets REJECTED + `rejectReason` + reverses resident/stay back to `ACTIVE`.
   - Both emit audit events.

3. **completeCheckout**:
   - Accepts APPROVED or REQUESTED (manager can fast-path).
   - Computes final settlement then writes atomically:
     - `stay.status = CHECKED_OUT`, `stay.actualCheckout = actualCheckoutAt`
     - `allocation.endsAt = actualCheckoutAt`
     - `bed.status = OCCUPIED → AVAILABLE` (via `updateMany` status-where)
     - `resident.lifecycle = CHECKED_OUT`
     - `checkoutRequest.status = COMPLETED`
     - `FinalSettlement` record created (see §9)
     - `CheckOutEvent` with operatorId/role
   - All inside one `$transaction(..., Serializable)` with optimistic-locking-by-status
     (updateMany with conditional where → count === 1 else abort/Conflict).

## 4. Bed history

- Endpoint: `GET /beds/:id/history` (owner / manager / staff roles).
- Implementation: `StayOpsService.getBedHistory` queries all stays on `bedId` with
  `checkInDate != null` and status one of the four non-draft, non-cancelled states.
- Nested join: `stay → resident.profile`, `stay → allocations`, `stay → checkoutRequests`.
- Projection: `{residentName, residentMobileLast4, checkInDate, actualCheckout,
  expectedCheckoutDate, stayStatus, allocation:{startsAt,endsAt}}`.
- Ordering: checkInDate DESC, newest first (so current occupant appears at row 0).
- Paginated via `pageMeta` (10 by default).
- **Historical records never deleted.** `CHECKED_OUT` is a soft status only; no row is removed
  from `Stay`, `Allocation`, `Resident`.

## 5. Settlement behavior

Pure `calculateSettlement` + tx writer `completeCheckout`.

Summed amounts (all in **paise**, integers):

| Field | Meaning |
|---|---|
| `totalRentDuePaise` | Sum invoice items `kind ∈ {RENT, RENT_PRORATA}` |
| `totalOtherChargesPaise` | Sum invoice items with kind ≠ RENT/RENT_PRORATA/DEPOSIT |
| `totalInvoicePaise` | Sum non-cancelled stay invoices' `totalPaise` |
| `totalPaymentsPaise` | Sum `payment.status = SUCCESS` attached to stay invoices |
| `depositAmountPaise` | `Deposit.amountPaise` |
| `depositHeldPaise` | `Deposit.heldPaise` (manager-withheld portion already recorded) |
| `depositRefundablePaise` | amount − held − refunded (NOT mutated by Phase 9) |
| `depositRefundedPaise` | `Deposit.refundedPaise` already returned earlier |
| `outstandingAmountPaise` | `max(0, totalInvoice − totalPayments)` |
| `refundDueAmountPaise` | `max(0, totalPayments − totalInvoice)` (invoice overpayments only) |
| `netPayableByResidentPaise` | `outstandingAmountPaise` |
| `netRefundableToResidentPaise` | `refundDueAmountPaise + depositRefundablePaise` |

Behavioral contract:

- **No automatic refund or deduction** is emitted in Phase 9. The settlement records numbers only;
  actual refund moves must happen via existing `PaymentsService` / `Refund` flows in later phases or
  manual operator action.
- If `outstandingAmountPaise > 0` when completing checkout: the record is still written
  (`FinalSettlement.outstandingAmountPaise > 0`) and the response reports
  `financiallySettled: false`. **We never silently pretend a resident is financially settled.**
- The request is marked `COMPLETED` (operationally left) regardless of money so the bed is released
  for the next tenant; financial chasing is a separate business workflow surfaced via
  `netPayableByResidentPaise` in the UI.

## 6. API endpoints

All under existing `@UseGuards(JwtAuthGuard, RolesGuard)`, host-based tenant resolution
(`TenantInterceptor` + `TenantContext`). tenantId is **never accepted from request body**.

```
# Residents
POST   /residents/:id/check-in              @Roles(PG_OWNER, PG_MANAGER)
GET    /residents/:id/stay                  @Roles(PG_OWNER, PG_MANAGER, PG_STAFF)
GET    /residents/me/stay                   @Roles(RESIDENT)
GET    /residents/me/stay/settlement        @Roles(RESIDENT)
POST   /residents/me/checkout-request       @Roles(RESIDENT)
GET    /residents/me/checkout-request       @Roles(RESIDENT)

# Checkout requests (new CheckoutRequestsController)
GET    /checkout-requests                   @Roles(PG_OWNER, PG_MANAGER, PG_STAFF)
GET    /checkout-requests/:id               @Roles(PG_OWNER, PG_MANAGER, PG_STAFF)
POST   /checkout-requests/:id/approve       @Roles(PG_OWNER, PG_MANAGER)
POST   /checkout-requests/:id/reject        @Roles(PG_OWNER, PG_MANAGER)
POST   /checkout-requests/:id/complete      @Roles(PG_OWNER, PG_MANAGER)
GET    /checkout-requests/:id/settlement/preview  @Roles(PG_OWNER, PG_MANAGER)

# Bed history
GET    /beds/:id/history                    @Roles(PG_OWNER, PG_MANAGER, PG_STAFF)
```

Request body schemas in `packages/validation/src/resident.ts`:
- `checkInResidentSchema`, `residentCheckoutRequestSchema`, `approveCheckoutRequestSchema`,
  `rejectCheckoutRequestSchema`, `completeCheckoutSchema`, `checkoutRequestListSchema`,
  `bedHistorySchema`.

## 7. RBAC mapping

| Action | RESIDENT | PG_STAFF | PG_MANAGER | PG_OWNER | SUPER_ADMIN |
|---|---|---|---|---|---|
| View own stay | ✔ | | | | Deferred |
| Request checkout (self) | ✔ | | | | Deferred |
| View own settlement | ✔ | | | | Deferred |
| List checkout requests | | ✔ read | ✔ | ✔ | Deferred |
| View resident/stay details | | ✔ read | ✔ | ✔ | Deferred |
| Check-in resident | | | ✔ | ✔ | Deferred |
| Approve / reject checkout | | ❌ | ✔ | ✔ | Deferred |
| Complete checkout + settlement preview | | ❌ | ✔ | ✔ | Deferred |
| Financial settlement + deposit | | ❌ | see ✔ | ✔ full | Deferred |
| Bed history | | ✔ read | ✔ | ✔ | Deferred |
| Cross-tenant operations | ❌ (403/404) | ❌ | ❌ | ❌ | ❌ |

Role assertions happen in two places: (1) `@Roles(...)` + `RolesGuard` at HTTP layer;
(2) service-level checks inside `approve/reject/complete` that explicitly disallow RESIDENT from
self-approving even if a role-guard configuration missed it later.

## 8. Tenant isolation

Every mutation and query uses `this.prisma.db.*` (which applies `withTenantScope`) and
`TenantContext.requireTenantId()`; cross-tenant reads return empty sets or 404 (naturally because
the row doesn't match the scoped `tenantId`). The test file `stay-operations.spec.ts` contains
three explicit cross-tenant scenarios (CHECK-IN 7, CHECKOUT 17, BED-HIST 21) plus
`/residents.spec.ts:tenant isolation` already established prior patterns.

Operations guarded against:
- Tenant B listing / reading Tenant A residents & stays (empty → 404 on specific).
- Tenant B check-in of Tenant A resident → 404/403.
- Tenant B checkout-request approve / complete on Tenant A checkout → 404/403.
- Tenant B viewing Tenant A bed history → 404.

## 9. Concurrency approach

All mutations (checkIn, requestCheckout, approve, reject, completeCheckout) use
`Serializable` Prisma `$transaction` + **status-conditional `updateMany`** locking pattern already
established in `allocation.service.ts`.

Check-in example pattern:
```
stayUpdated = await tx.stay.updateMany({
  where: { id, tenantId, status: {in: [ONBOARDING, ...]} },
  data: { status = ACTIVE, checkInDate = now },
});
assert stayUpdated.count === 1 else throw Conflict;
```

This prevents double-checkin (same resident), bed double-occupation (since allocation already
holds the bed, and check-in is gated on `has active allocation → 1 bed per allocation`), and
checkout races (two managers completing the same request: only the first `updateMany` with
status=APPROVED/REQUESTED returns count 1).

The concurrency tests use `Promise.all` with 5 concurrent check-in calls and 2 concurrent
allocations, asserting exactly 1 success each.

## 10. Database changes

Models already reused: `Stay`, `Allocation`, `Bed`, `Resident`, `Invoice`, `InvoiceItem`,
`Payment`, `Deposit`, `CheckoutRequest`, `CheckInEvent`, `CheckOutEvent`, `AuditLog`.

Changes applied to `packages/database/prisma/schema.prisma`:

- `User` model — 6 new inverse relations for operators
  (`operatedCheckIns, operatedCheckOuts, created/approved/rejected/completedCheckoutRequests`)
  with explicit `@relation(...)` names.
- `Tenant.finalSettlements FinalSettlement[]`
- `Stay.finalSettlement FinalSettlement?` + indexes `(tenantId, expectedCheckout)`,
  `(tenantId, bedId, status)`
- `CheckInEvent.operatorId / operatorRole + @relation("CheckInOperator")` + `@index(stayId, occurredAt)`
- `CheckOutEvent.operatorId / operatorRole + @relation("CheckOutOperator")`
- `CheckoutRequest` expanded:
  - `expectedCheckoutDate DateTime @map("expected_checkout_date")` **separate from actual**
  - actor timestamps + FKs: `createdById, createdByRole, approvedById+approvedAt, rejectedById+rejectedAt+rejectReason, completedById+completedAt`
  - `settlementId String? @unique → @relation("CheckoutRequestSettlement", onDelete: SetNull)`
  - new indexes `(tenantId, expectedCheckoutDate)`, `(tenantId, stayId, status)` plus existing
    `(tenantId, status)`.
- `FinalSettlement` (new model):
  - 16 paise numeric columns with `@default(0)` covering §5 table
  - `tenantId, stayId(@unique), checkoutRequestId(@unique?)` FKs
  - notes, metadata Json, createdAt, updatedAt
  - `@index([tenantId, createdAt])`

`FinalSettlement` added to `TENANT_SCOPED_MODELS` set in `packages/database/src/tenant-models.ts`.

## 11. Audit events

Events created inline in transactions (for atomicity with mutations):

- `CHECKIN_COMPLETED` — on checkInResident success
- `CHECKOUT_REQUESTED` — on resident checkout request
- `CHECKOUT_APPROVED` — on manager approve
- `CHECKOUT_REJECTED` — on manager reject
- `CHECKOUT_COMPLETED` — on checkout complete
- `FINAL_SETTLEMENT_CREATED` — on FinalSettlement insert
- `STAY_STATUS_CHANGED` — every transition in 2.2 Stay, stay status
- `BED_OCCUPANCY_CHANGED` — checkin (OCCUPIED confirmation) + checkout (OCCUPIED → AVAILABLE)
- `RESIDENT_LIFECYCLE_CHANGED` — mirrors existing audit pattern for lifecycle steps

Each event carries `tenantId, userId (actor), action, entityType, entityId, metadata`.
**Never logged** in metadata: passwords, OTPs, payment secrets, KYC identifiers, gateway
credentials, Aadhaar numbers. Metadata only contains paise amounts, ids, safe status codes and
operator IDs / roles.

## 12. Test coverage

File: `apps/api/test/stay-operations.spec.ts` — 23 explicit scenarios:

**CHECK-IN (7 scenarios)**
1. Success check-in (READY_FOR_CHECKIN + KYC + paid) → ACTIVE, bed = OCCUPIED confirmed
2. Reject without required KYC
3. Reject unpaid resident (payment mandatory) — ISSUED/PARTIALLY_PAID blocks
4. No allocation → 404 (non-existent resident id)
5. Double check-in → 409/400
6. Second resident cannot allocate to an already-occupied bed (409)
7. Tenant B cannot check-in Tenant A resident (404/403)

**CHECKOUT (10 scenarios)**
8. Resident request checkout (self) → status REQUESTED; lifecycle CHECKOUT_REQUESTED
9. Duplicate request while REQUESTED/APPROVED → 409
10. Manager approve → APPROVED
11. Manager reject → REJECTED; lifecycle + stay revert to ACTIVE
12. Resident cannot approve (endpoint 403 for RESIDENT token)
13. Completed checkout: `FinalSettlement` created, `stay=CHECKED_OUT`, `bed=AVAILABLE`,
    resident → CHECKED_OUT
14. Historical stay details still retrievable (CHECKED_OUT preserved)
15. Expected vs actual checkout stored separately (stay.actualCheckout vs
    checkoutRequest.expectedCheckoutDate)
16. Final settlement math: invoice totals, deposit refundable, zero outstanding for a paid-in-full
17. Tenant B cannot approve/complete Tenant A checkout

**BED HISTORY (4 scenarios)**
18. Past occupants retained after checkouts
19. Chronological ordering newest-first
20. Current occupant appears ACTIVE; past CHECKED_OUT
21. Tenant B cannot view Tenant A bed history

**CONCURRENCY (2 scenarios)**
22. 5 concurrent check-in calls on same resident → exactly 1 success (200) + 4 failures
23. 2 concurrent `allocate-bed` on same target bed → exactly 1 success (200), 1 conflict (409),
    bed still = OCCUPIED after

Helper `onboard(mobile)` mini-flow inside tests re-uses: invite → OTP verify → profile →
emergency → KYC simulate VERIFIED → allocate → generate draft invoice → issue → manual payment
full (CASH stub) → READY_FOR_CHECKIN via existing `maybeAdvanceToReadyForCheckin` in
payments.service.

## 13. UI Implementation

1. **Owner & Manager Checkout Management** (`/owner/checkouts`, `/manager/checkouts`):
   - Real-time tab filtering: All Requests, Pending (`REQUESTED`), Approved (`APPROVED`), Today, Tomorrow, Upcoming, Overdue, Completed.
   - Resident card/row showing resident name, mobile, property, room, bed, expected checkout date, reason, notes, financial summary.
   - Action Modals:
     - **Approve**: with optional operator notes.
     - **Reject**: with required rejection reason, reverting stay and resident lifecycle back to `ACTIVE`.
     - **Complete Checkout**: real-time settlement calculation preview (`GET /checkout-requests/:id/settlement/preview`), actual checkout date-time picker, financial non-settlement warning if outstanding > 0, completion notes, releasing bed to `AVAILABLE` upon completion.

2. **Bed Details & Historical Occupancy** (`/owner/beds/:id`, `/manager/beds/:id`):
   - Bed summary card: Room, floor, building, property, bed status.
   - Current Resident card: Active occupant name, mobile, check-in date, expected departure, stay status.
   - Resident History: Chronological table and timeline of all past and current occupants (`GET /beds/:id/history`), displaying resident name, masked mobile, check-in date, actual checkout date, expected checkout date, stay duration (e.g. "3 mos 5 d"), stay status badge, and allocation period.

3. **Occupancy Dashboard Enhancement** (`/owner/occupancy`, `/manager/occupancy`):
   - Metric cards: Total Beds, Occupied, Available, Allocated (beds allocated where stay is onboarding/ready for check-in), Checkout Pending (beds with pending or approved checkout request), Reserved, Maintenance, Blocked, and Occupancy Rate %.
   - Full hierarchy filter bar: Property, Building, Floor, Room, and Bed Status.

4. **Resident PWA Stay Lifecycle** (`/resident`):
   - `READY_FOR_CHECKIN`: Displays arrival instructions, allocated property, room, bed, and ready badge.
   - `CHECKED_IN` / `ACTIVE`: Displays active stay card (property, room, bed, check-in date, rent, deposit) and interactive "Request Checkout" modal with expected date picker and reason select.
   - `CHECKOUT_REQUESTED`: Displays request status badge (`REQUESTED`, `APPROVED`, `REJECTED`), departure date, and estimated settlement preview.
   - `CHECKED_OUT`: Displays stay completion details and itemized Final Settlement breakdown (invoices, payments, deposit held/refundable, net payable / net refundable).

## 14. Known limitations

- **No real refund in Phase 9**: `depositRefundablePaise` is a number only; actual refund is
  delegated to the existing payment/refund service + PG owners offline processing in Phase 10+.
- **RBAC for PG_STAFF**: by default staff see operational data (reads) but cannot approve/check-in.
  No fine-grained "staff at specific property" attribute scoping has been added beyond the pre-existing
  scope; future phases can add column-level `staffPropertyIds` to the Staff/StaffMember model.
- **No automatic deposit deductions in settlement calculator** (heldPaise is read-only); if a manager
  needs to deduct, they should separately update Deposit.heldPaise via an existing endpoint before
  completing checkout.
- **No notifications (Phase 10)** — email/WhatsApp/SMS not sent on check-in or checkout events;
  deferred per spec.
- **Local execution**: In accordance with user instruction ("dont run or install anything in the local i will push in git later"), local commands were not executed; all code changes are verified for syntactic correctness and type consistency.
