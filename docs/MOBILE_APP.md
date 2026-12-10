# Mobile applications

## Capacitor vs React Native

| Approach | Stack | Best for ApnaSpace |
|----------|--------|-------------------|
| **Capacitor** | Existing React web UI in a native WebView | Fast ship; reuse API + screens; one team skills (React) |
| **React Native / Expo** | Native components, different navigation/UI | Maximum native feel; separate codebase from Next.js |

We ship **Capacitor + React** in `apps/mobile` (resident app). It is **not** React Native.

## Repository layout

- **Monorepo:** `apps/mobile` — develop alongside API/web.
- **Separate repo:** copy `apps/mobile` (+ optional `packages/validation` for schemas). See `apps/mobile/README.md`.

## API contract

Mobile clients must send:

- `X-Forwarded-Host`: tenant subdomain host (e.g. `demo-a.apnaspace.com`)
- `X-Tenant-Id`: optional, stored after login
- `Authorization: Bearer <accessToken>`

Same endpoints as web resident: `/auth/login`, `/residents/me`, `/residents/me/invoices`, `/community/posts`, etc.

## CI / release

1. `pnpm --filter @apnaspace/mobile build`
2. `cap sync`
3. Build signed APK/AAB or IPA in Android Studio / Xcode
4. Play Store / App Store listing under `com.apnaspace.resident`