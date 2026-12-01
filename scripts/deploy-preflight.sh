#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# ApnaSpace Deployment Preflight & Migration Script
# ==============================================================================

echo "========================================================"
echo "🚀 ApnaSpace — Production Pre-flight Verification"
echo "========================================================"

# Load .env if present
if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

# 1. Check Node.js
NODE_MAJOR=$(node -v | cut -d'.' -f1 | tr -d 'v')
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "❌ Error: Node.js 20 LTS or higher is required. Found: $(node -v)"
  exit 1
fi
echo "✓ Node.js $(node -v) verified."

# 2. Check pnpm
if ! command -v pnpm &> /dev/null; then
  echo "❌ Error: pnpm is not installed. Please install pnpm."
  exit 1
fi
echo "✓ pnpm $(pnpm -v) verified."

# 3. Check critical environment variables
if [ -z "${DATABASE_URL:-}" ]; then
  echo "❌ Error: DATABASE_URL is not set."
  exit 1
fi

if [ -z "${JWT_SECRET:-}" ] || [ "${#JWT_SECRET}" -lt 32 ]; then
  echo "❌ Error: JWT_SECRET must be set and at least 32 characters long."
  exit 1
fi

if [ -z "${JWT_REFRESH_SECRET:-}" ] || [ "${#JWT_REFRESH_SECRET}" -lt 32 ]; then
  echo "❌ Error: JWT_REFRESH_SECRET must be set and at least 32 characters long."
  exit 1
fi

if [ "${NODE_ENV:-}" = "production" ] && [ "${OTP_DEV_BYPASS:-false}" = "true" ]; then
  echo "❌ Error: OTP_DEV_BYPASS must be false in production mode."
  exit 1
fi

echo "✓ Environment variables validated."

# 4. Run Prisma database migrations
echo "📦 Applying database migrations..."
pnpm --filter @apnaspace/database exec prisma migrate deploy
echo "✓ Database migrations applied successfully."

# 5. Build verification
echo "🔨 Running production build verification..."
pnpm build
echo "✓ Monorepo built successfully."

echo "========================================================"
echo "✅ ApnaSpace is ready for production deployment!"
echo "========================================================"
