-- Visitor gate pass fields
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "property_id" TEXT;
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "host_resident_id" TEXT;
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "purpose" TEXT;
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'EXPECTED';
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "checked_in_at" TIMESTAMP(3);
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "checked_out_at" TIMESTAMP(3);
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill qr_token for existing visitors
ALTER TABLE "visitors" ADD COLUMN IF NOT EXISTS "qr_token" TEXT;
UPDATE "visitors" SET "qr_token" = 'legacy_' || "id" WHERE "qr_token" IS NULL;
ALTER TABLE "visitors" ALTER COLUMN "qr_token" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "visitors_qr_token_key" ON "visitors"("qr_token");

CREATE INDEX IF NOT EXISTS "visitors_tenant_id_status_idx" ON "visitors"("tenant_id", "status");

ALTER TABLE "visitors" ADD CONSTRAINT "visitors_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "visitors" ADD CONSTRAINT "visitors_host_resident_id_fkey" FOREIGN KEY ("host_resident_id") REFERENCES "residents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "resident_mess_preferences" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "resident_id" TEXT NOT NULL,
    "opted_in" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "resident_mess_preferences_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "resident_mess_preferences_resident_id_key" ON "resident_mess_preferences"("resident_id");
CREATE INDEX IF NOT EXISTS "resident_mess_preferences_tenant_id_idx" ON "resident_mess_preferences"("tenant_id");
ALTER TABLE "resident_mess_preferences" ADD CONSTRAINT "resident_mess_preferences_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resident_mess_preferences" ADD CONSTRAINT "resident_mess_preferences_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "mess_procurements" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "property_id" TEXT,
    "expense_date" TIMESTAMP(3) NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "notes" TEXT,
    "recorded_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mess_procurements_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "mess_procurements_tenant_id_expense_date_idx" ON "mess_procurements"("tenant_id", "expense_date");
ALTER TABLE "mess_procurements" ADD CONSTRAINT "mess_procurements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "mess_procurements" ADD CONSTRAINT "mess_procurements_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "property_expenses" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "property_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "expense_date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "property_expenses_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "property_expenses_tenant_id_property_id_expense_date_idx" ON "property_expenses"("tenant_id", "property_id", "expense_date");
ALTER TABLE "property_expenses" ADD CONSTRAINT "property_expenses_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "property_expenses" ADD CONSTRAINT "property_expenses_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "room_utility_readings" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "property_id" TEXT NOT NULL,
    "room_id" TEXT NOT NULL,
    "meter_type" TEXT NOT NULL,
    "reading_value" DOUBLE PRECISION NOT NULL,
    "previous_reading_value" DOUBLE PRECISION,
    "units_consumed" DOUBLE PRECISION,
    "rate_paise_per_unit" INTEGER,
    "total_charge_paise" INTEGER,
    "read_at" TIMESTAMP(3) NOT NULL,
    "recorded_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "room_utility_readings_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "room_utility_readings_tenant_id_room_id_read_at_idx" ON "room_utility_readings"("tenant_id", "room_id", "read_at");
ALTER TABLE "room_utility_readings" ADD CONSTRAINT "room_utility_readings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_utility_readings" ADD CONSTRAINT "room_utility_readings_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_utility_readings" ADD CONSTRAINT "room_utility_readings_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;