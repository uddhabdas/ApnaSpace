-- AlterTable: check_in_events
ALTER TABLE "check_in_events" ADD COLUMN IF NOT EXISTS "operator_id" TEXT;
ALTER TABLE "check_in_events" ADD COLUMN IF NOT EXISTS "operator_role" "RoleCode";

-- AlterTable: check_out_events
ALTER TABLE "check_out_events" ADD COLUMN IF NOT EXISTS "operator_id" TEXT;
ALTER TABLE "check_out_events" ADD COLUMN IF NOT EXISTS "operator_role" "RoleCode";

-- AlterTable: checkout_requests
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "expected_checkout_date" TIMESTAMP(3);
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "created_by_id" TEXT;
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "created_by_role" "RoleCode";
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "approved_by_id" TEXT;
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "approved_at" TIMESTAMP(3);
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "rejected_by_id" TEXT;
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "rejected_at" TIMESTAMP(3);
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "reject_reason" TEXT;
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "completed_by_id" TEXT;
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "completed_at" TIMESTAMP(3);
ALTER TABLE "checkout_requests" ADD COLUMN IF NOT EXISTS "settlement_id" TEXT;

-- CreateTable: final_settlements
CREATE TABLE IF NOT EXISTS "final_settlements" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "stay_id" TEXT NOT NULL,
    "checkout_request_id" TEXT,
    "total_rent_due_paise" INTEGER NOT NULL DEFAULT 0,
    "total_other_charges_paise" INTEGER NOT NULL DEFAULT 0,
    "total_invoice_paise" INTEGER NOT NULL DEFAULT 0,
    "total_payments_paise" INTEGER NOT NULL DEFAULT 0,
    "deposit_amount_paise" INTEGER NOT NULL DEFAULT 0,
    "deposit_held_paise" INTEGER NOT NULL DEFAULT 0,
    "deposit_refundable_paise" INTEGER NOT NULL DEFAULT 0,
    "deposit_refunded_paise" INTEGER NOT NULL DEFAULT 0,
    "outstanding_amount_paise" INTEGER NOT NULL DEFAULT 0,
    "refund_due_amount_paise" INTEGER NOT NULL DEFAULT 0,
    "net_payable_by_resident_paise" INTEGER NOT NULL DEFAULT 0,
    "net_refundable_to_resident_paise" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "final_settlements_pkey" PRIMARY KEY ("id")
);

-- Unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS "idx_final_settlements_stay_id" ON "final_settlements"("stay_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_final_settlements_checkout_request_id" ON "final_settlements"("checkout_request_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_checkout_requests_settlement_id" ON "checkout_requests"("settlement_id");

-- Foreign Keys for final_settlements
ALTER TABLE "final_settlements" DROP CONSTRAINT IF EXISTS "final_settlements_tenant_id_fkey";
ALTER TABLE "final_settlements" ADD CONSTRAINT "final_settlements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "final_settlements" DROP CONSTRAINT IF EXISTS "final_settlements_stay_id_fkey";
ALTER TABLE "final_settlements" ADD CONSTRAINT "final_settlements_stay_id_fkey" FOREIGN KEY ("stay_id") REFERENCES "stays"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "final_settlements" DROP CONSTRAINT IF EXISTS "final_settlements_checkout_request_id_fkey";
ALTER TABLE "final_settlements" ADD CONSTRAINT "final_settlements_checkout_request_id_fkey" FOREIGN KEY ("checkout_request_id") REFERENCES "checkout_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Foreign Keys for checkout_requests
ALTER TABLE "checkout_requests" DROP CONSTRAINT IF EXISTS "checkout_requests_created_by_id_fkey";
ALTER TABLE "checkout_requests" ADD CONSTRAINT "checkout_requests_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "checkout_requests" DROP CONSTRAINT IF EXISTS "checkout_requests_approved_by_id_fkey";
ALTER TABLE "checkout_requests" ADD CONSTRAINT "checkout_requests_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "checkout_requests" DROP CONSTRAINT IF EXISTS "checkout_requests_rejected_by_id_fkey";
ALTER TABLE "checkout_requests" ADD CONSTRAINT "checkout_requests_rejected_by_id_fkey" FOREIGN KEY ("rejected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "checkout_requests" DROP CONSTRAINT IF EXISTS "checkout_requests_completed_by_id_fkey";
ALTER TABLE "checkout_requests" ADD CONSTRAINT "checkout_requests_completed_by_id_fkey" FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "checkout_requests" DROP CONSTRAINT IF EXISTS "checkout_requests_settlement_id_fkey";
ALTER TABLE "checkout_requests" ADD CONSTRAINT "checkout_requests_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "final_settlements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Foreign Keys for check_in_events and check_out_events
ALTER TABLE "check_in_events" DROP CONSTRAINT IF EXISTS "check_in_events_operator_id_fkey";
ALTER TABLE "check_in_events" ADD CONSTRAINT "check_in_events_operator_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "check_out_events" DROP CONSTRAINT IF EXISTS "check_out_events_operator_id_fkey";
ALTER TABLE "check_out_events" ADD CONSTRAINT "check_out_events_operator_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Indexes
CREATE INDEX IF NOT EXISTS "final_settlements_tenant_id_created_at_idx" ON "final_settlements"("tenant_id", "created_at");
CREATE INDEX IF NOT EXISTS "checkout_requests_tenant_id_status_idx" ON "checkout_requests"("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "checkout_requests_tenant_id_expected_checkout_date_idx" ON "checkout_requests"("tenant_id", "expected_checkout_date");
CREATE INDEX IF NOT EXISTS "checkout_requests_tenant_id_stay_id_status_idx" ON "checkout_requests"("tenant_id", "stay_id", "status");
CREATE INDEX IF NOT EXISTS "check_in_events_stay_id_occurred_at_idx" ON "check_in_events"("stay_id", "occurred_at");
CREATE INDEX IF NOT EXISTS "stays_tenant_id_expected_checkout_idx" ON "stays"("tenant_id", "expected_checkout");
CREATE INDEX IF NOT EXISTS "stays_tenant_id_bed_id_status_idx" ON "stays"("tenant_id", "bed_id", "status");
