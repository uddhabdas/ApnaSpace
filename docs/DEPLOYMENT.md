# ApnaSpace — Production Deployment Guide

This guide covers deployment instructions for the **ApnaSpace** multi-tenant PG / hostel management platform across containerized (Docker / Docker Compose), cloud VM, and Kubernetes environments.

---

## 1. Architecture & Services

The ApnaSpace platform consists of three primary runtime workloads and two data services:

| Component | Technology | Default Port | Internal Role |
|---|---|---|---|
| **Web Portal** (`apps/web`) | Next.js 15 (Standalone) | `3000` | Owner, Manager, Resident, and Super Admin dashboards |
| **Core API** (`apps/api`) | NestJS 11 + Express | `4000` | REST API, multi-tenant middleware, Auth, KYC, Payments |
| **Worker** (`apps/worker`) | NestJS + BullMQ | N/A | Asynchronous tasks, overdue checks, notification reminders |
| **Database** | PostgreSQL 16+ | `5432` | Relational data store with Prisma ORM |
| **Cache & Queues** | Redis 7+ | `6379` | BullMQ queues, rate limiting, distributed session locking |

---

## 2. Pre-flight Verification

Before deploying any production instance, run the automated preflight check:

```bash
pnpm deploy:preflight
```

This script:
1. Validates Node.js (>= 20 LTS) and pnpm (>= 9.15).
2. Verifies that all required production environment variables are present and secure.
3. Applies pending Prisma database migrations (`prisma migrate deploy`).
4. Runs a full monorepo build verification.

---

## 3. Environment Variables Configuration

Copy `.env.production.example` to your production deployment environment:

```bash
cp .env.production.example .env.production
```

### Essential Production Variables

```ini
NODE_ENV=production
PORT=4000
WEB_ORIGIN=https://app.yourdomain.com,https://yourdomain.com
API_PUBLIC_URL=https://api.yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
OTP_DEV_BYPASS=false
ENABLE_SWAGGER=false

# PostgreSQL Connection String
DATABASE_URL=postgresql://apnaspace_user:YOUR_SECURE_PASSWORD@db.yourdomain.com:5432/apnaspace?schema=public&connection_limit=20

# Redis Connection String
REDIS_URL=redis://redis.yourdomain.com:6379

# Generate with: openssl rand -hex 32
JWT_SECRET=YOUR_64_CHAR_HEX_ACCESS_TOKEN_SECRET
JWT_REFRESH_SECRET=YOUR_64_CHAR_HEX_REFRESH_TOKEN_SECRET
```

> [!IMPORTANT]
> - `OTP_DEV_BYPASS` must **always** be set to `false` in production.
> - `JWT_SECRET` and `JWT_REFRESH_SECRET` must be cryptographically generated 256-bit secrets (at least 32 characters long).

---

## 4. Deployment Methods

### Option A: Docker Compose (Single Host / VPS)

The repository provides a production Docker Compose setup in `infra/docker-compose.prod.yml`.

1. **Configure Environment**:
   ```bash
   cp .env.production.example .env
   # Edit .env with your production credentials
   ```

2. **Launch All Services**:
   ```bash
   docker compose -f infra/docker-compose.prod.yml up -d --build
   ```

3. **Check Container Status**:
   ```bash
   docker compose -f infra/docker-compose.prod.yml ps
   ```

4. **Run Initial Database Migration**:
   ```bash
   docker compose -f infra/docker-compose.prod.yml exec api npx prisma migrate deploy --schema=packages/database/prisma/schema.prisma
   ```

---

### Option B: Cloud PaaS (Render, Railway, Fly.io, ECS, DigitalOcean)

#### 1. Database & Redis
- Provision a managed PostgreSQL 16+ instance.
- Provision a managed Redis 7+ instance.
- Copy connection strings into `DATABASE_URL` and `REDIS_URL`.

#### 2. Deploy Core API (`apps/api`)
- **Build command**: `pnpm install --frozen-lockfile && pnpm db:generate && pnpm --filter @apnaspace/api build`
- **Start command**: `node apps/api/dist/main.js`
- **Health check path**: `/health` (HTTP 200) or `/health/ready` (checks DB + Redis)

#### 3. Deploy Background Worker (`apps/worker`)
- **Build command**: `pnpm install --frozen-lockfile && pnpm db:generate && pnpm --filter @apnaspace/worker build`
- **Start command**: `node apps/worker/dist/main.js`

#### 4. Deploy Next.js Web (`apps/web`)
- **Environment variable**: Set `NEXT_PUBLIC_API_URL=https://api.yourdomain.com`
- **Build command**: `pnpm install --frozen-lockfile && pnpm --filter @apnaspace/web build`
- **Start command**: `pnpm --filter @apnaspace/web start` (or `node apps/web/server.js` if using standalone Docker)
- **Health check path**: `/`

---

## 5. Reverse Proxy & Domain Routing (Nginx / Caddy / Cloudflare)

Configure your reverse proxy or Cloudflare load balancer:

- `https://yourdomain.com` $\to$ Proxy to `web:3000`
- `https://*.yourdomain.com` $\to$ Proxy to `web:3000` (for tenant subdomains)
- `https://api.yourdomain.com` $\to$ Proxy to `api:4000`

### Nginx Example:
```nginx
# API
server {
    server_name api.yourdomain.com;
    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Web (Multi-tenant subdomains)
server {
    server_name yourdomain.com *.yourdomain.com;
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

## 6. Health & Readiness Endpoints

- **API Liveness Probe**: `GET http://localhost:4000/health`
  Returns `{"success": true, "data": {"status": "ok"}}`
- **API Readiness Probe**: `GET http://localhost:4000/health/ready`
  Validates live connectivity to both PostgreSQL and Redis. Returns HTTP 503 if any dependency is down.
- **Web Liveness Probe**: `GET http://localhost:3000/`
