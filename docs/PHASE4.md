# Phase 4 — Property hierarchy

## Principle

ApnaSpace is a **generic** multi-tenant PG SaaS. No real customer PG is hard-coded in application logic.

A production PG is created later by `PLATFORM_SUPER_ADMIN` → Create Tenant → Create Owner → Owner configures property/rooms/beds.

Development seed uses only synthetic tenants:

- `demo-pg-alpha` (`demo-a.localhost`) — `owner@demo-a.example`
- `demo-pg-beta` (`demo-b.localhost`) — `owner@demo-b.example`

Password (demo only): `Password123!`

## Hierarchy

```
Tenant → Property → Building → Floor → Room → Bed
```

Occupancy is derived from **bed.status** (no redundant counters).

## APIs

| Method | Path | Roles |
|--------|------|-------|
| GET/POST | `/properties` | read: owner/manager/staff · write: owner/manager |
| GET/PATCH | `/properties/:id` | same |
| POST | `/properties/:id/deactivate` | owner |
| GET/POST | `/properties/:id/buildings` | … |
| GET/PATCH | `/buildings/:id` | … |
| POST | `/buildings/:id/deactivate` | … |
| GET/POST | `/buildings/:id/floors` | … |
| GET/PATCH | `/floors/:id` | … |
| GET/POST | `/floors/:id/rooms` | … |
| GET/PATCH | `/rooms/:id` | … |
| GET/POST | `/rooms/:id/beds` | … |
| GET/PATCH | `/beds/:id` | … |
| GET | `/beds?status=&propertyId=&…` | … |
| GET | `/occupancy` · `/properties/:id/occupancy` | … |

All queries are tenant-scoped via existing ALS + Prisma extension. Host resolves tenant; body `tenant_id` is ignored.

## Constraints

- Unique room number per floor per tenant
- Unique bed label per room per tenant
- Unique building code per property per tenant
- Unique floor number per building per tenant
- Room capacity > 0; rent/deposit ≥ 0
- Cannot add more beds than room capacity
- Soft deactivation (`INACTIVE` / `BLOCKED`) instead of hard deletes where history matters
- Existing partial unique index: one active allocation per bed

## UI

Owner/manager:

- `/owner/properties`, `/owner/properties/[id]`
- `/owner/rooms`
- `/owner/occupancy`

Same screens under `/manager/*`.

## Audit actions

`PROPERTY_*`, `BUILDING_*`, `FLOOR_*`, `ROOM_*`, `BED_*`, `BED_STATUS_CHANGED`

## Tenant isolation

- Tenant comes from host + JWT ALS context — never from request body.
- Prisma `withTenantScope` merges `tenantId` into every tenant-owned query (flat `{ ...where, tenantId }` so unique `update`/`delete` still work).
- Cross-tenant GET/PATCH by UUID returns 404/denied under the caller's tenant.

## Testing / CI

- API suite: `apps/api/test/property.spec.ts` plus existing auth/isolation/OTP/health tests.
- Local/CI tests reset the public schema, run migrations, then seed Demo PG Alpha/Beta.
- GitHub Actions: migrate deploy → lint → typecheck → test → build (Postgres + Redis services).

## Out of scope (later phases)

Resident allocation, check-in/out, rent, Super Admin onboarding UI — not implemented in Phase 4.
