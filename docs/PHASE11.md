# ApnaSpace — Phase 11: Super Admin, Tenant Management, Platform Analytics & Public PG Discovery

## Overview

Phase 11 establishes two foundational pillars for the ApnaSpace multi-tenant platform:
1. **Platform Control Plane (Super Admin)**: Centralized command and control for ApnaSpace operations, enabling cross-tenant fleet governance, tenant lifecycle state machines (Active, Suspended, Deactivated), global bed capacity analytics, property hierarchy drill-downs, cross-tenant search, and tamper-evident audit trails.
2. **Public PG Discovery & Landing Platform**: Public marketplace and individual branded PG web portals for prospective residents. Features verified amenities, room options, GIS coordinates with Haversine "Near Me" search, OpenStreetMap visual previews, open-redirect protection for custom domains, and strict privacy guarantees (zero leakage of private resident identities, internal bed IDs, or tenant secrets).

---

## Architectural Principles

1. **Strict Separation of Platform vs. Tenant Scopes**:
   - Platform Super Admin operations use un-scoped Prisma access (`PrismaService.raw`) strictly guarded by `RolesGuard` checking for `PLATFORM_SUPER_ADMIN` role (`isPlatformSuperAdmin: true`).
   - Tenant Owner/Manager operations remain strictly tenant-isolated via `TenantContext` and `PrismaService.db`.
2. **Phase 12 Commercial Boundary (No Faked Revenue)**:
   - ApnaSpace platform subscription billing is scheduled for Phase 12.
   - Platform revenue KPI cards and owner pending payment views explicitly return an unconfigured state (`configured: false`, `totalRevenuePaise: 0`, note: `"Platform subscription billing is not configured yet. Reserved for Phase 12"`). Resident rental payments are never conflated with platform software fees.
3. **Public Discovery Privacy & Security**:
   - Unauthenticated discovery APIs (`/public/pgs`, `/public/pgs/nearby`, `/public/pgs/:slug`) only return PGs with `tenant.status = ACTIVE` and `publicProfile.visibility = PUBLIC`.
   - Never leaks private resident records, KYC documents, staff user accounts, internal database primary keys, or internal bed identifiers.
4. **Open-Redirect & URL Defense**:
   - Custom URLs provided by PG owners are validated against strict regex (`^https?://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(/.*)?$`).
   - Dangerous schemes such as `javascript:`, `data:`, or protocol-relative URLs (`//`) are strictly rejected.
5. **GIS Geolocation & Discovery Performance**:
   - Composite database indexes on `[visibility, city]`, `[visibility, locality]`, `[latitude, longitude]`, and `[startingPricePaise]`.
   - Haversine great-circle distance algorithm computes accurate Euclidean distances in kilometers for "Near Me" discovery.
6. **Automatic Lifecycle Synchronization**:
   - When a tenant is transitioned to `SUSPENDED` or `DEACTIVATED`, the public profile's visibility is automatically synchronized to prevent prospective residents from discovering or booking suspended PGs.

---

## Data Model

### `TenantVisibility` Enum
- `PUBLIC`: Listed on public search, city browse, and near-me discovery.
- `UNLISTED`: Hidden from public search; accessible only via direct link (`/pg/:slug`).
- `SUSPENDED`: Inaccessible to public; synchronized when tenant account is suspended by platform super admin.

### `TenantPublicProfile` Model
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | Unique public profile identifier |
| `tenantId` | `String` | `@unique` | One-to-one foreign key to `Tenant` |
| `slug` | `String` | `@unique` | URL slug (e.g. `zen-coliving`) |
| `name` | `String` | | Display name of the PG |
| `shortDescription` | `String?` | | Card tagline for discovery grids |
| `description` | `String?` | | Full markdown/text overview |
| `visibility` | `TenantVisibility` | `@default(PUBLIC)` | Public listing visibility |
| `customUrl` | `String?` | | Safe external domain/website |
| `genderPolicy` | `String` | `@default("COED")` | Gender policy: `COED`, `MALE`, `FEMALE` |
| `foodIncluded` | `Boolean` | `@default(false)` | Whether food/meals are included |
| `foodType` | `String?` | | Type of food provided |
| `startingPricePaise`| `Int?` | | Base starting price per month in paise |
| `minPricePaise` | `Int?` | | Minimum room rate in paise |
| `maxPricePaise` | `Int?` | | Maximum room rate in paise |
| `roomTypes` | `Json?` | | Array of room sharing options and prices |
| `amenities` | `Json?` | | Array of verified amenities |
| `rules` | `Json?` | | Array of house rules |
| `photos` | `Json?` | | Array of image URLs |
| `coverImageUrl` | `String?` | | Hero cover image URL |
| `logoUrl` | `String?` | | PG brand logo URL |
| `contactPhone` | `String?` | | Public inquiry phone |
| `contactEmail` | `String?` | | Public inquiry email |
| `address` | `String?` | | Full street address |
| `locality` | `String?` | | Locality or neighborhood |
| `city` | `String?` | | City |
| `state` | `String?` | | State |
| `pincode` | `String?` | | Postal code |
| `latitude` | `Float?` | | GPS Latitude (-90 to 90) |
| `longitude` | `Float?` | | GPS Longitude (-180 to 180) |
| `locationAccuracy`| `String?` | | Accuracy flag (`EXACT`, `APPROXIMATE`, `PRESET`) |
| `publishedAt` | `DateTime?` | | Publication timestamp |
| `createdAt` | `DateTime` | `@default(now())` | Creation timestamp |
| `updatedAt` | `DateTime` | `@updatedAt` | Modification timestamp |

**Indexes**:
- `@@index([visibility, city])`
- `@@index([visibility, locality])`
- `@@index([latitude, longitude])`
- `@@index([startingPricePaise])`

---

## REST API Endpoints

### Platform Super Admin (`/platform/*`)
All `/platform/*` endpoints require `Authorization: Bearer <token>` and `PLATFORM_SUPER_ADMIN` role.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/platform/dashboard` | 10 KPI drill-down cards, fleet status, and recent activity |
| `GET` | `/platform/analytics/beds` | Bed inventory distribution & PG-by-PG occupancy breakdown |
| `GET` | `/platform/tenants` | Paginated tenant list with search and status filtering |
| `GET` | `/platform/tenants/:id` | Detailed single PG record with owner info and counts |
| `POST` | `/platform/tenants` | Provision new tenant with owner credentials and profile |
| `PATCH` | `/platform/tenants/:id` | Update tenant name or lifecycle status (ACTIVE, SUSPENDED, DEACTIVATED) |
| `POST` | `/platform/tenants/:id/owner` | Assign or reassign PG Owner account |
| `GET` | `/platform/tenants/:id/hierarchy` | Full Property → Building → Floor → Room → Bed drill-down |
| `GET` | `/platform/search?q=...` | Cross-tenant global search across PGs, properties, and owners |
| `GET` | `/platform/activity` | Tamper-evident platform audit log feed |

### Public Discovery (`/public/*`)
Unauthenticated endpoints for prospective residents and public users.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/public/pgs` | Filtered PG discovery search (city, locality, gender, food, price, sorting) |
| `GET` | `/public/pgs/nearby` | GIS Geolocation search using Haversine distance (`lat`, `lng`, `radiusKm`) |
| `GET` | `/public/pgs/cities` | Distinct cities with active public PG counts |
| `GET` | `/public/pgs/:slug` | Branded PG detail (amenities, room options, rules, map, safe custom URL) |

### Owner Profile Management (`/tenants/current/public-profile`)
Requires `PG_OWNER` role on the current tenant host.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/tenants/current/public-profile` | Fetch existing public profile configuration |
| `PUT` | `/tenants/current/public-profile` | Upsert and publish public profile, GIS coordinates, and amenities |

---

## Frontend Pages & Components

1. **Public Landing Page** (`/`):
   - Hero header with instant search (City & Locality).
   - Popular IT tech hub city shortcuts.
   - Value propositions for residents and operators.
   - Role launchpad (Owner, Manager, Resident, Platform Admin).
2. **Public PG Discovery** (`/find-pg`):
   - Comprehensive filters (City, Locality, Gender Policy, Food Included, Max Budget, Sort Order).
   - "Find Near Me" button utilizing HTML5 Geolocation.
   - Listing card grid with verified badges, starting price, and amenities.
3. **Cities Directory** (`/cities`):
   - Dynamic cards showing verified PG counts per city.
4. **Branded Public PG Page** (`/pg/[slug]`):
   - Hero cover photo, logo, verified badges.
   - Room options & monthly prices.
   - Amenities checklist and house rules.
   - Interactive OpenStreetMap preview.
   - Direct owner phone/email contact.
   - Safe external custom website link banner.
5. **Super Admin Dashboard** (`/admin`):
   - 10 KPI drill-down cards with real-time fleet capacity.
   - Explicit Phase 12 subscription billing empty state.
   - Global cross-tenant search.
   - Recent activity stream.
6. **Tenant Fleet Management** (`/admin/pgs`):
   - Searchable, filterable PG table.
   - "Onboard New PG" modal for provisioning customer tenants.
7. **Single Tenant Control & Hierarchy** (`/admin/pgs/[id]`):
   - Lifecycle state switcher (Active, Suspend, Deactivate).
   - Owner reassignment.
   - Full hierarchy tree (Property → Building → Floor → Room → Bed with masked resident names).
8. **Bed Analytics** (`/admin/analytics`):
   - Capacity metrics (Total, Occupied, Available, Maintenance, Blocked).
   - PG-by-PG occupancy rate table with visual progress indicators.
9. **Platform Audit Trail** (`/admin/activity`):
   - Complete governance event stream.
10. **Owner Public Profile Editor** (`/owner/public-profile`):
    - Full editor for public presence, amenities, room types, rules, and GIS coordinates.
11. **GIS Location Picker Component** (`components/location-picker.tsx`):
    - Latitude/Longitude validation.
    - Browser GPS detection.
    - Tech-hub quick presets.
    - OpenStreetMap live embed.

---

## Verification & Automated Tests

Automated test suite is located in `apps/api/test/platform-discovery.spec.ts`:
- **RBAC**: Ensures regular tenant owners are rejected from `/platform/*` (403), while platform super admin is admitted (200).
- **Platform Telemetry**: Validates 10 KPI calculations and verifies platform revenue explicitly declares billing is unconfigured.
- **Tenant Provisioning**: Provisions customer PGs with slug and owner account; verifies duplicate slug rejection (409).
- **Lifecycle Transition**: Suspends tenant and confirms automatic synchronization of public visibility (`SUSPENDED`).
- **Owner Reassignment**: Reassigns tenant ownership.
- **Hierarchy Inspection**: Verifies full multi-level property drill-down.
- **GIS Geolocation**: Tests Haversine distance computation and distance-based sorting.
- **Discovery Privacy**: Verifies that no resident names, KYC data, or internal bed IDs are leaked to public APIs.
- **Open-Redirect Defense**: Validates that malformed or dangerous external URLs (`javascript:`) are rejected.
