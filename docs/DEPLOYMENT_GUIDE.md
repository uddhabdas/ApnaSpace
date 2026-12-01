# ApnaSpace — Comprehensive Production Deployment & Operations Guide

This guide is the complete operational and deployment handbook for the **ApnaSpace Multi-Tenant PG & Hostel Management SaaS Platform**.

---

## 1. System Architecture & Topology

ApnaSpace follows a decoupled, multi-tier cloud-native architecture:

```
                                 [ Cloudflare / DNS / SSL ]
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     ▼                                                 ▼
          [ apps/web — Next.js 15 ]                           [ apps/api — NestJS 11 ]
           (Custom Domains & Subdomains)                       (REST API & Middleware)
                     │                                                 │
                     │ (Client API Requests)                           │ (OLTP Queries)
                     └────────────────────────┬────────────────────────┘
                                              ▼
                             ┌─────────────────────────────────┐
                             │    Managed PostgreSQL 16+       │
                             │   (Multi-Tenant Prisma Schema)  │
                             └────────────────┬────────────────┘
                                              │ (Job Sweeps)
                                              ▼
                                 [ apps/worker — BullMQ ]
                                              │
                                              ▼
                                   [ Managed Redis 7+ ]
                                (Queues & Rate Limiting)
```

### Workload Inventory

| Service | Technology | Default Port | Scaling Strategy | Health Probe |
|---|---|---|---|---|
| **Web Portal** (`apps/web`) | Next.js 15 App Router | `3000` | Horizontal (Stateless) | `GET /` (HTTP 200) |
| **Core API** (`apps/api`) | NestJS 11 + Express | `4000` | Horizontal (Stateless) | `GET /health` & `GET /health/ready` |
| **Worker** (`apps/worker`) | NestJS + BullMQ | N/A (Headless) | Single Active or Distributed Locks | Process Liveness |
| **Database** | PostgreSQL 16+ | `5432` | Primary + Read Replicas with PgBouncer | `pg_isready` |
| **Cache & Queues** | Redis 7+ | `6379` | Managed Cluster / Persistence | `redis-cli ping` |

---

## 2. Infrastructure Requirements

### Minimum Production Specifications

- **Next.js Web Frontend**:
  - CPU: 1 vCPU
  - RAM: 1 GB (2 GB recommended during build)
  - Disk: 10 GB SSD
- **Core API Backend**:
  - CPU: 2 vCPU
  - RAM: 2 GB
  - Disk: 20 GB SSD
- **Background Worker**:
  - CPU: 1 vCPU
  - RAM: 1 GB
  - Disk: 10 GB SSD
- **PostgreSQL Database**:
  - Version: 16 LTS
  - RAM: 2 GB minimum (with connection pooling enabled, max 100 connections)
  - Storage: 20 GB SSD with automated point-in-time recovery (PITR)
- **Redis**:
  - Version: 7.0+
  - RAM: 512 MB to 1 GB with AOF/RDB persistence enabled

---

## 3. Environment Variables Configuration

Copy `.env.production.example` into your secrets manager (e.g. AWS Secrets Manager, Doppler, Vault, or host environment variables).

```ini
# Core Environment
NODE_ENV=production
PORT=4000
WEB_ORIGIN=https://app.apnaspace.com,https://apnaspace.com
API_PUBLIC_URL=https://api.apnaspace.com
NEXT_PUBLIC_API_URL=https://api.apnaspace.com
OTP_DEV_BYPASS=false
ENABLE_SWAGGER=false
LOG_LEVEL=info

# Database (PostgreSQL 16 with connection pooling)
DATABASE_URL=postgresql://apnaspace_user:STRONG_SECURE_PASSWORD@postgres-host:5432/apnaspace?schema=public&connection_limit=20&pool_timeout=10

# Redis (Redis 7+ for queues, sessions, and brute force lockout)
REDIS_URL=redis://default:REDIS_AUTH_PASSWORD@redis-host:6379

# Cryptographic Secrets (Generate with: openssl rand -hex 32)
JWT_SECRET=YOUR_64_CHAR_HEX_ACCESS_TOKEN_SECRET
JWT_REFRESH_SECRET=YOUR_64_CHAR_HEX_REFRESH_TOKEN_SECRET
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=30d

# Object Storage (AWS S3 / Cloudflare R2 / MinIO)
S3_BUCKET=apnaspace-prod-uploads
S3_REGION=ap-south-1
S3_ACCESS_KEY=YOUR_S3_ACCESS_KEY
S3_SECRET_KEY=YOUR_S3_SECRET_KEY
S3_ENDPOINT=
S3_FORCE_PATH_STYLE=false

# Payment Gateway (e.g. Razorpay, Cashfree, or Stripe)
PAYMENT_PROVIDER=stub
PAYMENT_PROVIDER_KEY=
PAYMENT_PROVIDER_SECRET=
PAYMENT_WEBHOOK_SECRET=

# KYC Provider
KYC_PROVIDER=stub
KYC_PROVIDER_KEY=

# Notification Providers
WHATSAPP_PROVIDER=stub
WHATSAPP_API_KEY=
SMS_PROVIDER=stub
SMS_API_KEY=
EMAIL_PROVIDER=stub
SMTP_URL=smtp://smtp-user:smtp-password@smtp.sendgrid.net:587
```

> [!CAUTION]
> In production environments:
> - `OTP_DEV_BYPASS` must **always** be set to `false`.
> - `JWT_SECRET` and `JWT_REFRESH_SECRET` must be distinct, high-entropy 256-bit keys. The application will fail startup if placeholder or default values are detected in `NODE_ENV=production`.

---

## 4. Database Provisioning & Migration Process

### Step 1: Provision Managed PostgreSQL
Create a PostgreSQL 16 database and execute user setup:

```sql
CREATE DATABASE apnaspace;
CREATE USER apnaspace_user WITH ENCRYPTED PASSWORD 'YOUR_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE apnaspace TO apnaspace_user;
```

### Step 2: Apply Migrations
Always run Prisma migrations before starting new application containers:

```bash
# In CI/CD or via deployment runner
pnpm --filter @apnaspace/database exec prisma migrate deploy
```

> [!NOTE]
> `prisma migrate deploy` is strictly non-destructive. It executes only committed migration files recorded in `packages/database/prisma/migrations` and updates `_prisma_migrations` table without schema resets.

---

## 5. Build Commands & Artifact Generation

From the repository root:

```bash
# 1. Install exact production dependencies
pnpm install --frozen-lockfile

# 2. Validate Prisma schema & compile database client
pnpm --filter @apnaspace/database exec prisma validate
pnpm --filter @apnaspace/database generate
pnpm --filter @apnaspace/database build

# 3. Build shared validation, config, and types packages
pnpm --filter @apnaspace/types build
pnpm --filter @apnaspace/config build
pnpm --filter @apnaspace/validation build

# 4. Build Core API
pnpm --filter @apnaspace/api build

# 5. Build Background Worker
pnpm --filter @apnaspace/worker build

# 6. Build Next.js Web Application
pnpm --filter @apnaspace/web build
```

---

## 6. Deployment Procedures

### Method 1: Production Docker Compose (Single Host / VPS)

The production stack is codified in `infra/docker-compose.prod.yml`.

```bash
# 1. Copy production environment file
cp .env.production.example .env

# 2. Launch all services in detached mode
docker compose -f infra/docker-compose.prod.yml up -d --build

# 3. Verify healthy running status
docker compose -f infra/docker-compose.prod.yml ps

# 4. Run database migrations inside container
docker compose -f infra/docker-compose.prod.yml exec api npx prisma migrate deploy --schema=packages/database/prisma/schema.prisma
```

### Method 2: Cloud Container Services (ECS / Render / Fly.io / Railway / K8s)

Deploy each workload independently with its dedicated Dockerfile:

1. **API Service**:
   - Dockerfile: `apps/api/Dockerfile`
   - Port: `4000`
   - Healthcheck: `GET http://localhost:4000/health`
2. **Worker Service**:
   - Dockerfile: `apps/worker/Dockerfile`
   - Start Command: `node apps/worker/dist/worker/src/main.js`
   - Instances: 1 (recommended) to prevent redundant scheduling without Redis lock contention.
3. **Web Service**:
   - Dockerfile: `apps/web/Dockerfile`
   - Build Arg: `NEXT_PUBLIC_API_URL=https://api.yourdomain.com`
   - Port: `3000`
   - Healthcheck: `GET http://localhost:3000/`

---

## 7. Domain, DNS & SSL Configuration

Configure your DNS provider (e.g. Cloudflare):

| Type | Name | Target | Purpose | Proxy Status |
|---|---|---|---|---|
| `A` / `CNAME` | `@` (Root) | Web IP / Ingress | Public Homepage & Find PG | Proxied (Orange Cloud) |
| `A` / `CNAME` | `*` (Wildcard) | Web IP / Ingress | Tenant Custom Subdomains | Proxied (Orange Cloud) |
| `A` / `CNAME` | `api` | API IP / Ingress | Core REST API | Proxied (Orange Cloud) |

### Nginx Reverse Proxy Configuration (Sample)

```nginx
# API Backend
server {
    listen 443 ssl http2;
    server_name api.apnaspace.com;

    ssl_certificate /etc/letsencrypt/live/apnaspace.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/apnaspace.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}

# Web Portal & Tenant Subdomains
server {
    listen 443 ssl http2;
    server_name apnaspace.com *.apnaspace.com;

    ssl_certificate /etc/letsencrypt/live/apnaspace.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/apnaspace.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 8. Health Checks & Verification

Verify each deployment stage using automated health probes:

- **API Liveness Probe**:
  ```bash
  curl -i https://api.apnaspace.com/health
  # Expected: HTTP 200 OK {"success": true, "data": {"status": "ok"}}
  ```
- **API Readiness Probe**:
  ```bash
  curl -i https://api.apnaspace.com/health/ready
  # Expected: HTTP 200 OK — checks live connections to PostgreSQL and Redis.
  # Returns HTTP 503 if any dependency is unreachable.
  ```
- **Web Frontend Probe**:
  ```bash
  curl -i https://apnaspace.com/
  # Expected: HTTP 200 OK
  ```

---

## 9. Backup & Disaster Recovery Procedures

### Automated Database Backup
Execute daily PostgreSQL snapshots using `pg_dump`:

```bash
#!/bin/bash
BACKUP_DIR="/backups/postgres"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="$BACKUP_DIR/apnaspace_$TIMESTAMP.sql.gz"

mkdir -p $BACKUP_DIR
pg_dump -U apnaspace_user -h postgres-host apnaspace | gzip > $FILENAME

# Keep 30 days retention
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

### Database Restore Procedure
To restore from a backup:

```bash
# 1. Terminate active backend connections
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'apnaspace' AND pid <> pg_backend_pid();

# 2. Restore backup
gunzip < apnaspace_backup.sql.gz | psql -U apnaspace_user -h postgres-host -d apnaspace
```

---

## 10. Rollback Process

If a critical issue occurs during deployment:

1. **Rollback Container Image / Application Version**:
   - Re-deploy the previously tagged Docker image or Git commit:
   ```bash
   git checkout <PREVIOUS_STABLE_COMMIT>
   docker compose -f infra/docker-compose.prod.yml up -d --build
   ```
2. **Database Rollback Guidelines**:
   - If a migration added columns, existing models remain functional (backward-compatible additions).
   - If an issue is discovered with schema changes, deploy a forward migration (`fix_...`) rather than running destructive rollbacks.

---

## 11. Troubleshooting Guide

| Symptom | Probable Cause | Resolution |
|---|---|---|
| `(!) Tenant context is required` | Request dispatched without host or `X-Tenant-Id` header | Ensure user is signed in to an active property. API automatically falls back to user's primary membership; verify `TenantMembership` exists in DB. |
| API returns `401 Unauthorized` | JWT access token expired | The frontend API client automatically performs a silent refresh using `POST /auth/refresh`. Ensure refresh cookies/tokens are stored. |
| `REDIS_URL: connection refused` | Redis service is stopped or misconfigured | Check Redis service status (`redis-cli ping`). Verify security group and firewall port 6379 rules. |
| Worker not processing jobs | Worker process exited or BullMQ queue stalled | Inspect worker logs via `docker compose logs -f worker`. Ensure worker connects with `enableReadyCheck: false`. |
| Next.js static asset 404 | Standalone bundle missing static assets | Ensure `COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static` exists in `apps/web/Dockerfile`. |

