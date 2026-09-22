# Phase 5 — Resident onboarding + bed allocation

## Principle

Generic multi-tenant onboarding. No real customer PG is hard-coded.

Real PGs are created later by `PLATFORM_SUPER_ADMIN`. Demo seed uses `demo-pg-alpha` / `demo-pg-beta` only.

## Lifecycle (Phase 5)

```
INVITED
  → OTP_VERIFIED          (OTP verify)
  → PROFILE_PENDING       (resident opens/updates profile)
  → BED_ALLOCATED         (staff allocate-bed transaction)
```

`PROFILE_PENDING` means the resident is in the profile/onboarding phase (no separate `PROFILE_COMPLETED` enum value). Future states (`KYC_*`, `AGREEMENT_*`, `PAYMENT_*`, check-in) are **not** implemented yet.

Transitions are enforced by `LifecycleService` — clients cannot PATCH arbitrary `lifecycleStatus`.

## Flows

### Invitation

`POST /residents` (OWNER / MANAGER)

- Body: `mobile`, optional `expectedCheckIn`
- Creates `Resident` with `INVITED`
- Idempotent if same mobile already exists for tenant
- Audit: `RESIDENT_INVITED`
- `tenantId` from server context only

### OTP

Reuse existing Redis OTP (`/auth/resident/send-otp`, `/auth/resident/verify-otp`):

- Invite required
- Hashed OTP, TTL, cooldown, throttle
- Links `User`, `TenantMembership` role `RESIDENT`
- `INVITED` → `OTP_VERIFIED`

### Profile + emergency contacts

Resident-only:

- `GET /residents/me`
- `PATCH /residents/me/profile`
- `GET|POST /residents/me/emergency-contacts`
- `PATCH|DELETE /residents/me/emergency-contacts/:id`

Residents cannot change tenant, lifecycle, stay, allocation, or other residents.

### Bed allocation

`POST /residents/:id/allocate-bed` (OWNER / MANAGER)

Requires:

- Lifecycle `PROFILE_PENDING`
- Profile `fullName`
- ≥1 emergency contact
- Bed `AVAILABLE`, room `ACTIVE`, same tenant

**Single DB transaction:**

1. `SELECT … FOR UPDATE` on bed  
2. Create/update Stay (`ONBOARDING`)  
3. Create Allocation (`endsAt` null)  
4. Bed → `OCCUPIED`  
5. Resident → `BED_ALLOCATED`  
6. Audit logs  

Concurrency: one winner; loser gets `409`. Relies on row lock + `allocations_one_active_per_bed`.

Manual `PATCH /beds/:id` cannot set `OCCUPIED` — allocation workflow only.

## APIs

| Method | Path | Roles |
|--------|------|-------|
| GET | `/residents` | owner/manager/staff (paginated filters) |
| POST | `/residents` | owner/manager |
| GET | `/residents/me` | resident |
| PATCH | `/residents/me/profile` | resident |
| * | `/residents/me/emergency-contacts…` | resident |
| GET | `/residents/:id` | staff + own resident |
| POST | `/residents/:id/allocate-bed` | owner/manager |
| GET | `/residents/:id/stay` | staff |
| GET | `/residents/:id/allocation` | staff |
| GET | `/beds/available` | staff |

## RBAC

- OWNER / MANAGER: invite + allocate  
- STAFF: list/view only  
- RESIDENT: own profile/contacts only  

## Audit

`RESIDENT_INVITED`, `RESIDENT_PROFILE_UPDATED`, `EMERGENCY_CONTACT_*`, `BED_ALLOCATED`, `RESIDENT_LIFECYCLE_CHANGED`, `BED_STATUS_CHANGED`

## UI

- Owner/Manager: `/owner/residents`, `/manager/residents` (+ detail)
- Resident: `/resident` OTP → profile → dashboard status

## Tests

`apps/api/test/residents.spec.ts` covers invite, OTP, profile, isolation, allocate, double-allocate, concurrent allocate, CRUD OCCUPIED block.

## Out of scope

KYC providers, payments, eSign, WhatsApp/SMS provider, check-in/checkout, Super Admin tenant UI.
