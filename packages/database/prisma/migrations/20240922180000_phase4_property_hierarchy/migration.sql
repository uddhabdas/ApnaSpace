-- AlterEnum
ALTER TYPE "RoomKind" ADD VALUE IF NOT EXISTS 'FOUR_BED';

-- CreateEnum
CREATE TYPE "StructureStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "RoomStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'BLOCKED');

-- AlterTable properties
ALTER TABLE "properties"
  ADD COLUMN IF NOT EXISTS "display_name" TEXT,
  ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "contact_phone" TEXT,
  ADD COLUMN IF NOT EXISTS "contact_email" TEXT,
  ADD COLUMN IF NOT EXISTS "status" "StructureStatus" NOT NULL DEFAULT 'ACTIVE';

CREATE INDEX IF NOT EXISTS "properties_tenant_id_status_idx" ON "properties"("tenant_id", "status");

-- AlterTable buildings
ALTER TABLE "buildings"
  ADD COLUMN IF NOT EXISTS "code" TEXT,
  ADD COLUMN IF NOT EXISTS "number_of_floors" INTEGER,
  ADD COLUMN IF NOT EXISTS "status" "StructureStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "buildings" SET "code" = CONCAT('B-', SUBSTRING("id"::text, 1, 8)) WHERE "code" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "buildings_tenant_id_property_id_code_key" ON "buildings"("tenant_id", "property_id", "code");

-- AlterTable floors
ALTER TABLE "floors"
  ADD COLUMN IF NOT EXISTS "display_order" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "status" "StructureStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS "floors_tenant_id_building_id_number_key" ON "floors"("tenant_id", "building_id", "number");

-- AlterTable rooms
ALTER TABLE "rooms"
  ADD COLUMN IF NOT EXISTS "room_kind" "RoomKind" NOT NULL DEFAULT 'CUSTOM',
  ADD COLUMN IF NOT EXISTS "capacity" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "monthly_rent_paise" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "security_deposit_paise" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "status" "RoomStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX IF NOT EXISTS "rooms_tenant_id_status_idx" ON "rooms"("tenant_id", "status");

-- AlterTable beds
ALTER TABLE "beds"
  ADD COLUMN IF NOT EXISTS "bed_number" TEXT;

-- Capacity integrity: rooms.capacity must be > 0
ALTER TABLE "rooms" DROP CONSTRAINT IF EXISTS "rooms_capacity_positive";
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_capacity_positive" CHECK ("capacity" > 0);
ALTER TABLE "rooms" DROP CONSTRAINT IF EXISTS "rooms_rent_non_negative";
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_rent_non_negative" CHECK ("monthly_rent_paise" >= 0);
ALTER TABLE "rooms" DROP CONSTRAINT IF EXISTS "rooms_deposit_non_negative";
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_deposit_non_negative" CHECK ("security_deposit_paise" >= 0);
