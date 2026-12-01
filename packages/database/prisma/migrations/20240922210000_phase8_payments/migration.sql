-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('ONLINE', 'UPI', 'CASH', 'BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('STUB', 'RAZORPAY', 'CASHFREE', 'MANUAL');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('REQUESTED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WebhookEventType" AS ENUM ('PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'PAYMENT_EXPIRED', 'REFUND_SUCCESS', 'REFUND_FAILED');

-- AlterEnum: Add new values to PaymentStatus with proper ordering
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'CREATED' BEFORE 'INITIATED';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'EXPIRED' BEFORE 'REFUNDED';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'CANCELLED' BEFORE 'REFUNDED';
COMMIT;

-- AlterTable: payments - add new columns
ALTER TABLE "payments" ADD COLUMN "resident_id" TEXT;
ALTER TABLE "payments" ADD COLUMN "reference" TEXT;
ALTER TABLE "payments" ADD COLUMN "notes" TEXT;
ALTER TABLE "payments" ADD COLUMN "received_at" TIMESTAMP(3);
ALTER TABLE "payments" ADD COLUMN "expires_at" TIMESTAMP(3);
ALTER TABLE "payments" ADD COLUMN "provider_payment_id" TEXT;
ALTER TABLE "payments" ADD COLUMN "provider_order_id" TEXT;
ALTER TABLE "payments" ADD COLUMN "provider_event_id" TEXT;
ALTER TABLE "payments" ADD COLUMN "gateway_metadata" JSONB;
ALTER TABLE "payments" ADD COLUMN "created_by_id" TEXT;
ALTER TABLE "payments" ADD COLUMN "created_by_role" "RoleCode";
ALTER TABLE "payments" ADD COLUMN "idempotency_key" TEXT;

-- AlterTable: payments - cast method from TEXT to PaymentMethod enum (safe - no data yet)
ALTER TABLE "payments" ALTER COLUMN "method" DROP DEFAULT;
ALTER TABLE "payments" ALTER COLUMN "method" TYPE "PaymentMethod" USING "method"::"PaymentMethod";

-- AlterTable: payments - cast provider from TEXT to PaymentProvider enum (safe - no data yet)
ALTER TABLE "payments" ALTER COLUMN "provider" DROP DEFAULT;
ALTER TABLE "payments" ALTER COLUMN "provider" TYPE "PaymentProvider" USING "provider"::"PaymentProvider";

-- AlterTable: payments - change status default from INITIATED to CREATED
ALTER TABLE "payments" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "payments" ALTER COLUMN "status" SET DEFAULT 'CREATED'::"PaymentStatus";

-- AlterTable: payments - make idempotency_key UNIQUE
ALTER TABLE "payments" ADD CONSTRAINT "idx_payments_idempotency_key" UNIQUE ("idempotency_key");

-- AddForeignKey: payments.resident_id -> residents(id) ON DELETE CASCADE
ALTER TABLE "payments" ADD CONSTRAINT "payments_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: payments.created_by_id -> users(id) ON DELETE SET NULL
ALTER TABLE "payments" ADD CONSTRAINT "payments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex: payments composite and single-column indexes
CREATE INDEX "payments_tenant_id_invoice_id_idx" ON "payments"("tenant_id", "invoice_id");
CREATE INDEX "payments_tenant_id_resident_id_idx" ON "payments"("tenant_id", "resident_id");
CREATE INDEX "payments_provider_payment_id_idx" ON "payments"("provider_payment_id");
CREATE INDEX "payments_provider_order_id_idx" ON "payments"("provider_order_id");
CREATE INDEX "payments_provider_event_id_idx" ON "payments"("provider_event_id");

-- AlterTable: payment_transactions - cast provider from TEXT to PaymentProvider enum
ALTER TABLE "payment_transactions" ALTER COLUMN "provider" DROP DEFAULT;
ALTER TABLE "payment_transactions" ALTER COLUMN "provider" TYPE "PaymentProvider" USING "provider"::"PaymentProvider";

-- AlterTable: payment_transactions - add new columns
ALTER TABLE "payment_transactions" ADD COLUMN "provider_order_id" TEXT;
ALTER TABLE "payment_transactions" ADD COLUMN "provider_event_id" TEXT;
ALTER TABLE "payment_transactions" ADD COLUMN "event_type" "WebhookEventType";
ALTER TABLE "payment_transactions" ADD COLUMN "amount_paise" INTEGER;
ALTER TABLE "payment_transactions" ADD COLUMN "verified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable: payment_transactions - make provider_event_id UNIQUE
ALTER TABLE "payment_transactions" ADD CONSTRAINT "idx_payment_transactions_provider_event_id" UNIQUE ("provider_event_id");

-- CreateIndex: payment_transactions provider_order_id index
CREATE INDEX "payment_transactions_provider_order_id_idx" ON "payment_transactions"("provider_order_id");

-- AlterTable: refunds - add new columns
ALTER TABLE "refunds" ADD COLUMN "status" "RefundStatus" NOT NULL DEFAULT 'REQUESTED';
ALTER TABLE "refunds" ADD COLUMN "provider_refund_id" TEXT;
ALTER TABLE "refunds" ADD COLUMN "created_by_id" TEXT;
ALTER TABLE "refunds" ADD COLUMN "created_by_role" "RoleCode";
ALTER TABLE "refunds" ADD COLUMN "processed_at" TIMESTAMP(3);
ALTER TABLE "refunds" ADD COLUMN "failure_reason" TEXT;
ALTER TABLE "refunds" ADD COLUMN "notes" TEXT;
ALTER TABLE "refunds" ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AddForeignKey: refunds.created_by_id -> users(id) ON DELETE SET NULL
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex: refunds indexes
CREATE INDEX "refunds_tenant_id_status_idx" ON "refunds"("tenant_id", "status");
CREATE INDEX "refunds_provider_refund_id_idx" ON "refunds"("provider_refund_id");

-- CreateTable: tenant_receipt_sequences
CREATE TABLE "tenant_receipt_sequences" (
    "tenant_id" TEXT NOT NULL,
    "next_value" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "tenant_receipt_sequences_pkey" PRIMARY KEY ("tenant_id")
);

-- AddForeignKey: tenant_receipt_sequences.tenant_id -> tenants(id) ON DELETE CASCADE
ALTER TABLE "tenant_receipt_sequences" ADD CONSTRAINT "tenant_receipt_sequences_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: receipts - add new columns
ALTER TABLE "receipts" ADD COLUMN "resident_id" TEXT;
ALTER TABLE "receipts" ADD COLUMN "property_id" TEXT;
ALTER TABLE "receipts" ADD COLUMN "amount_paise" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "receipts" ADD COLUMN "method" "PaymentMethod";
ALTER TABLE "receipts" ADD COLUMN "payment_date" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "receipts" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ISSUED';
ALTER TABLE "receipts" ADD COLUMN "metadata" JSONB;
ALTER TABLE "receipts" ADD COLUMN "created_by_id" TEXT;
ALTER TABLE "receipts" ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill payment_date for existing rows (set to created_at)
UPDATE "receipts" SET "payment_date" = "created_at" WHERE "payment_date" IS NULL;

-- Make payment_date non-nullable after backfill
ALTER TABLE "receipts" ALTER COLUMN "payment_date" SET NOT NULL;
ALTER TABLE "receipts" ALTER COLUMN "payment_date" DROP DEFAULT;

-- AddForeignKey: receipts resident_id -> residents(id) ON DELETE CASCADE
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: receipts property_id -> properties(id) ON DELETE CASCADE
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: receipts created_by_id -> users(id) ON DELETE SET NULL
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex: receipts indexes
CREATE INDEX "receipts_tenant_id_resident_id_idx" ON "receipts"("tenant_id", "resident_id");
CREATE INDEX "receipts_tenant_id_payment_date_idx" ON "receipts"("tenant_id", "payment_date");
