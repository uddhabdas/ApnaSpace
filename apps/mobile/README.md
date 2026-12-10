# ApnaSpace Mobile (Capacitor + React)

**Capacitor ≠ React Native.** This app is a **React + Vite** UI wrapped with [Capacitor](https://capacitorjs.com/) for Android/iOS. It calls the same ApnaSpace API as `apps/web`.

For a **standalone GitHub repo**, copy this entire `apps/mobile` directory (or use `git subtree split`). Replace workspace deps if needed:

- `@apnaspace/validation` → copy only `loginSchema` locally, or publish the package.

## Prerequisites

- Node 20+
- pnpm (or npm)
- Android Studio (Android) and/or Xcode (iOS, macOS only)

## Setup

```bash
cp .env.example .env
# Edit VITE_API_URL and VITE_TENANT_HOST

pnpm install
pnpm dev          # browser at http://localhost:5173
```

### Android emulator API URL

Use `VITE_API_URL=http://10.0.2.2:4000` so the emulator reaches your machine’s API.

### Physical device

Use your LAN IP, e.g. `VITE_API_URL=http://192.168.1.10:4000`, and ensure API `WEB_ORIGIN`/CORS allow the app (Capacitor uses `https://localhost` origin on device).

## Native projects

Generate platforms once:

```bash
pnpm build
pnpm exec cap add android   # first time
pnpm exec cap add ios       # macOS only, first time
pnpm cap:sync
pnpm cap:open:android
```

Shortcut:

```bash
pnpm android
```

## Features (v0.1)

- Resident login (password)
- Dashboard: stay summary, due invoices
- Invoice list
- Community feed + poll vote
- Secure token storage via `@capacitor/preferences`

## Roadmap

- OTP login, push notifications (reuse API `/push/subscribe`)
- Deep links to invoice payment (Razorpay / in-app browser)
- Owner/manager flavor (`com.apnaspace.owner`)

## Monorepo

`apps/mobile` is **not** in the root `pnpm-workspace` (keeps Vercel/web lockfile lean). From repo root:

```bash
pnpm mobile:dev
# or
cd apps/mobile && pnpm install && pnpm dev
```