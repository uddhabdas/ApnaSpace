# ApnaSpace — Phase 12: SaaS Subscription, Plans, Entitlements & Platform Revenue

## 1. Overview

Phase 12 builds the commercial monetization and software subscription layer of ApnaSpace. It empowers ApnaSpace to operate as a multi-tenant B2B SaaS platform for PG and hostel owners with:
- **Tiered Packaging & Feature Quotas**: Database-driven plans (`STARTER`, `GROWTH`, `PROFESSIONAL`, `ENTERPRISE`, plus custom customer tiers) with fine-grained feature flags and quota enforcement (`MAX_PROPERTIES`, `MAX_BEDS`, `MAX_RESIDENTS`, `WHATSAPP_NOTIFICATIONS`, etc.).
- **Strict Server-Side Entitlement Guarding**: Real-time enforcement returning standardized HTTP 403 `PLAN_LIMIT_REACHED` errors before mutating operational inventory.
- **Robust Subscription Lifecycle State Machine**: Autonomous handling of `TRIAL`, `ACTIVE`, `PAST_DUE`, `GRACE_PERIOD`, `SUSPENDED`, `CANCELLED`, and `EXPIRED` states.
- **Commercial Billing & Invoicing Engine**: Automated generation of GST-compliant SaaS subscription invoices (`APN-SUB-YYYYMM-XXXX`) and atomic payment verification (`APN-PAY-YYYYMM-XXXX`).
- **Strict Financial Domain Separation**: Uncompromising boundary between resident billing (rent, security deposits, utility tokens) and platform billing (SaaS license fees). Platform revenue is strictly computed from settled `SubscriptionPayment` records (`status = 'SUCCESS'`).
- **Promotions & Discount Engine**: Time-bound, percentage/fixed coupons with max redemptions and usage auditing.
- **Automated Lifecycle Sweeps**: Background workers handling trial expiration warnings, renewal invoicing, grace-period transitions, and delinquency suspensions.
- **Dedicated Portals**: PG Owner Billing Dashboard (`/owner/billing`) & Plan Comparison (`/owner/billing/plans`), alongside Super Admin Fleet Management (`/admin/subscriptions`), Plan Editor (`/admin/plans`), Platform Revenue (`/admin/revenue`), and Receivables Drill-down (`/admin/pending-payments`).

---

## 2. Core Architectural Principles

1. **Strict Financial Separation**:
   - Platform revenue is **never** derived from or combined with resident rent invoices or resident deposits (`Invoice`, `Payment`).
   - Platform revenue is exclusively tracked through dedicated `SubscriptionInvoice` and `SubscriptionPayment` models.
2. **Atomic Payment & Subscription Transitions**:
   - Payment verification runs within a Prisma `$transaction` (`tx`), simultaneously:
     - Marking `SubscriptionPayment` as `SUCCESS`.
     - Marking `SubscriptionInvoice` as `PAID`.
     - Advancing `Subscription.currentPeriodStart` & `currentPeriodEnd`.
     - Setting `Subscription.status = 'ACTIVE'`.
     - Incrementing `Coupon.currentRedemptions` and logging `CouponRedemption`.
3. **Usage-Protected Plan Transitions**:
   - Upgrades immediately take effect upon payment.
   - Downgrades are strictly protected by server-side usage checks: if current inventory (properties, beds, residents) exceeds the target plan's limits, the downgrade is rejected with `PLAN_LIMIT_REACHED`.
4. **Non-Blocking Notifications**:
   - All 14 subscription notification event types are dispatched asynchronously with structured metadata and idempotency keys, guaranteeing that email/WhatsApp/SMS queue failures never abort billing operations.
5. **Zero External Credentials Dependency**:
   - The payment gateway leverages the existing `PAYMENT_PROVIDER` abstraction with a robust stub provider in development and CI environments.

---

## 3. Data Model & Schema

### Enums
- `SubscriptionStatus`: `TRIAL`, `ACTIVE`, `PAST_DUE`, `GRACE_PERIOD`, `SUSPENDED`, `CANCELLED`, `EXPIRED`
- `BillingCycle`: `MONTHLY`, `ANNUAL`
- `SubscriptionInvoiceStatus`: `DRAFT`, `ISSUED`, `PAID`, `PARTIALLY_PAID`, `OVERDUE`, `VOID`
- `SubscriptionPaymentStatus`: `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`
- `EntitlementValueType`: `NUMERIC`, `BOOLEAN`, `STRING`
- `CouponDiscountType`: `PERCENTAGE`, `FIXED`

### Database Entities
1. **`SubscriptionPlan`**: System and custom pricing tiers with monthly and annual price in paise, trial length, and active flags.
2. **`PlanEntitlement`**: Feature flags and quotas associated with a plan (`featureKey`, `valueType`, `numericValue`, `booleanValue`, `stringValue`).
3. **`Subscription`**: Tenant's operational software subscription, linking `tenantId` to `planId`, billing cycle, period bounds, and grace expiration.
4. **`SubscriptionInvoice`**: Official tax invoices with prefix `APN-SUB-YYYYMM-XXXX`, line items, 18% GST calculation, coupon discounts, and balance tracking.
5. **`SubscriptionPayment`**: Payment transaction record with prefix `APN-PAY-YYYYMM-XXXX`, payment gateway identifier, and settlement timestamp.
6. **`Coupon`**: Promotional discount definitions (code, discount type, value, expiry date, redemption caps).
7. **`CouponRedemption`**: Audit trail record for every coupon applied to a subscription payment.

---

## 4. API Endpoints

### PG Owner Billing Endpoints
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/owner/billing` | Get current subscription, resource quotas, usage meters, and recent invoices | `PG_OWNER`, `PG_MANAGER` |
| `GET` | `/owner/billing/plans` | List active plans for upgrade/downgrade comparison | `PG_OWNER`, `PG_MANAGER` |
| `POST` | `/owner/billing/upgrade` | Request plan upgrade; generates renewal invoice | `PG_OWNER` |
| `POST` | `/owner/billing/downgrade` | Request plan downgrade with usage validation | `PG_OWNER` |
| `POST` | `/owner/billing/cancel` | Cancel subscription at end of billing cycle | `PG_OWNER` |
| `POST` | `/owner/billing/payments/initiate` | Initiate subscription invoice payment with optional coupon | `PG_OWNER` |
| `POST` | `/owner/billing/payments/verify` | Atomically verify gateway payment and activate plan | `PG_OWNER` |
| `POST` | `/owner/billing/coupons/validate` | Check promo code validity, discount, and constraints | `PG_OWNER`, `PG_MANAGER` |

### Super Admin Control Plane Endpoints
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/platform/subscriptions` | Fleet subscription table with filters (`status`, `search`, pagination) | `PLATFORM_SUPER_ADMIN` |
| `GET` | `/platform/subscriptions/:id` | Subscription detail with complete invoice and payment history | `PLATFORM_SUPER_ADMIN` |
| `POST` | `/platform/subscriptions/:id/manual-action` | Admin override: extend trial, force activate, change plan, suspend, reactivate | `PLATFORM_SUPER_ADMIN` |
| `GET` | `/platform/plans` | List all system and custom plans | `PLATFORM_SUPER_ADMIN` |
| `POST` | `/platform/plans` | Create a new custom plan with entitlements | `PLATFORM_SUPER_ADMIN` |
| `PATCH` | `/platform/plans/:id` | Update plan pricing, entitlements, or active status | `PLATFORM_SUPER_ADMIN` |
| `GET` | `/platform/billing/revenue` | Platform revenue dashboard: Total Collected, MRR, ARR, PG leaderboard, Plan revenue | `PLATFORM_SUPER_ADMIN` |
| `GET` | `/platform/billing/pending-payments` | Delinquency drill-down of all unpaid owner software invoices | `PLATFORM_SUPER_ADMIN` |
| `GET` | `/platform/billing/coupons` | List all promotional coupons | `PLATFORM_SUPER_ADMIN` |
| `POST` | `/platform/billing/coupons` | Create a new discount coupon | `PLATFORM_SUPER_ADMIN` |
| `POST` | `/platform/billing/webhook` | Webhook endpoint for asynchronous payment gateway events | Public / Signed |

---

## 5. Automated Lifecycle Worker & Queue

A dedicated BullMQ queue and scheduler (`subscription-lifecycle`) runs recurring background sweeps:
1. **Trial Expiration & Warning**:
   - Transitions expired trials (`trialEndsAt <= now`) to `EXPIRED`.
   - Sends non-blocking reminder notification when trial has $\le 3$ days remaining.
2. **Renewal Invoicing**:
   - Detects active subscriptions ending within 3 days.
   - Generates next-period `SubscriptionInvoice` (`ISSUED`) with GST and sends payment reminder.
3. **Past Due & Grace Period Enforcement**:
   - Transitions active subscriptions with past period-ends and unpaid invoices to `PAST_DUE`.
   - Assigns a 7-day grace period window (`gracePeriodEnd = now + 7 days`).
   - Dispatches `SUBSCRIPTION_PAST_DUE` and `SUBSCRIPTION_GRACE_PERIOD` notifications.
4. **Automatic Suspension**:
   - Transitions accounts where `gracePeriodEnd <= now` to `SUSPENDED`.
   - Logs audit trail and sends `SUBSCRIPTION_SUSPENDED` alert.

---

## 6. Notification Event Types

Fourteen dedicated subscription notification events are supported:
- `SUBSCRIPTION_TRIAL_STARTED`
- `SUBSCRIPTION_TRIAL_EXPIRING`
- `SUBSCRIPTION_PAYMENT_SUCCESS`
- `SUBSCRIPTION_PAYMENT_FAILED`
- `SUBSCRIPTION_RENEWAL_REMINDER`
- `SUBSCRIPTION_PAST_DUE`
- `SUBSCRIPTION_GRACE_PERIOD`
- `SUBSCRIPTION_SUSPENDED`
- `SUBSCRIPTION_REACTIVATED`
- `SUBSCRIPTION_CANCELLED`
- `SUBSCRIPTION_INVOICE_GENERATED`
- `SUBSCRIPTION_RECEIPT_AVAILABLE`
- `PLAN_UPGRADED`
- `PLAN_DOWNGRADED`

---

## 7. Verification & Testing

The integration test suite (`apps/api/test/subscriptions.spec.ts`) verifies:
1. Retrieval of seeded plans and feature entitlements.
2. Automatic provisioning of 14-day free trials upon new tenant registration.
3. Server-side quota enforcement on `MAX_PROPERTIES`, `MAX_BEDS`, and `MAX_RESIDENTS` returning `PLAN_LIMIT_REACHED`.
4. Coupon creation, validation, and calculation of percentage/fixed discounts.
5. Upgrade flow with invoice generation (`APN-SUB-*`), atomic payment verification (`APN-PAY-*`), and immediate entitlement expansion.
6. Downgrade rejection when active usage exceeds target plan limits.
7. Accurate MRR/ARR and platform revenue computation with complete separation from resident rent.
8. Super Admin manual overrides and trial extensions.
9. Idempotent execution of lifecycle background sweeps.
