-- Phase 11: Super Admin, Tenant Management, Platform Analytics & Public Discovery Migration
-- Idempotent schema updates for TenantPublicProfile and TenantVisibility

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'TenantVisibility') THEN
        CREATE TYPE "TenantVisibility" AS ENUM ('PUBLIC', 'UNLISTED', 'SUSPENDED');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS "tenant_public_profiles" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short_description" TEXT,
    "description" TEXT,
    "visibility" "TenantVisibility" NOT NULL DEFAULT 'PUBLIC',
    "custom_url" TEXT,
    "gender_policy" TEXT,
    "food_included" BOOLEAN NOT NULL DEFAULT false,
    "food_type" TEXT,
    "starting_price_paise" INTEGER,
    "min_price_paise" INTEGER,
    "max_price_paise" INTEGER,
    "room_types" JSONB,
    "amenities" JSONB,
    "rules" JSONB,
    "photos" JSONB,
    "cover_image_url" TEXT,
    "logo_url" TEXT,
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "address" TEXT,
    "locality" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "location_accuracy" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_public_profiles_pkey" PRIMARY KEY ("id")
);

-- Unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS "tenant_public_profiles_tenant_id_key" ON "tenant_public_profiles"("tenant_id");
CREATE UNIQUE INDEX IF NOT EXISTS "tenant_public_profiles_slug_key" ON "tenant_public_profiles"("slug");

-- Performance indexes for public discovery and geo search
CREATE INDEX IF NOT EXISTS "tenant_public_profiles_visibility_city_idx" ON "tenant_public_profiles"("visibility", "city");
CREATE INDEX IF NOT EXISTS "tenant_public_profiles_visibility_locality_idx" ON "tenant_public_profiles"("visibility", "locality");
CREATE INDEX IF NOT EXISTS "tenant_public_profiles_latitude_longitude_idx" ON "tenant_public_profiles"("latitude", "longitude");
CREATE INDEX IF NOT EXISTS "tenant_public_profiles_starting_price_paise_idx" ON "tenant_public_profiles"("starting_price_paise");

-- Foreign key constraints
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'tenant_public_profiles_tenant_id_fkey'
    ) THEN
        ALTER TABLE "tenant_public_profiles" ADD CONSTRAINT "tenant_public_profiles_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END$$;
