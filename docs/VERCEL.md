# Deploy ApnaSpace Web on Vercel

## Required project setting (fixes 404 after a green build)

1. Vercel → **Project** → **Settings** → **General**
2. **Root Directory** → **Edit** → set to **`apps/web`**
3. **Save** → **Deployments** → **Redeploy** latest `main`

The Next.js app lives under `apps/web`. If Root Directory is the repository root, Turbo can build successfully but Vercel serves the wrong folder → **404 NOT_FOUND**.

## Config in repo

`apps/web/vercel.json` runs install/build from the monorepo root (`pnpm` workspace).

## Environment variables (Production)

| Variable | Example |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com` |

Redeploy after changing env vars.

## API / worker

Vercel hosts **only** the Next.js frontend. NestJS API and worker deploy separately (Docker/VPS/Railway). Point `NEXT_PUBLIC_API_URL` at that API.