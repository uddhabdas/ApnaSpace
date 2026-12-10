# Phase P1 — Daily PG operations

## Mess & kitchen

| Endpoint | Role | Purpose |
|----------|------|---------|
| `GET /mess/meal-plans` | Staff | Weekly menus |
| `POST /mess/menus` | Owner/Manager | Publish menu items |
| `POST /mess/attendance` | Staff | QR/manual meal attendance |
| `POST /mess/procurement` | Owner/Manager | Grocery spend log |
| `PATCH /residents/me/mess-opt-in` | Resident | Opt in/out of mess |

## Visitors

| Endpoint | Purpose |
|----------|---------|
| `POST /visitors` | Create pass + `qrPassUrl` |
| `GET /public/visitor-pass/:qrToken` | Public pass display |
| `POST /visitors/check-in` / `check-out` | Gate desk |

## Staff

| Endpoint | Purpose |
|----------|---------|
| `GET /staff` | List PG team |
| `POST /staff` | Add manager/warden account |

## Property P&L

| Endpoint | Purpose |
|----------|---------|
| `POST /property-expenses` | Salaries, repairs, power |
| `POST /utility-readings` | Room sub-meter entry + charge calc |
| `GET /property-pl/summary` | Collections vs expenses (net profit) |

Owner UI: `/owner/mess`, `/owner/visitors`, `/owner/staff`, `/owner/property-pl`.