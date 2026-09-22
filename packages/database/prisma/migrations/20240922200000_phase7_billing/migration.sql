-- AlterTable
ALTER TABLE "invoices" ADD COLUMN "idempotency_key" TEXT,
ADD COLUMN "issued_at" TIMESTAMP(3),
ADD COLUMN "cancelled_at" TIMESTAMP(3),
ADD COLUMN "cancel_reason" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "invoices_tenant_id_idempotency_key_key" ON "invoices"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "invoices_tenant_id_stay_id_idx" ON "invoices"("tenant_id", "stay_id");

-- CreateTable
CREATE TABLE "tenant_invoice_sequences" (
    "tenant_id" TEXT NOT NULL,
    "next_value" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "tenant_invoice_sequences_pkey" PRIMARY KEY ("tenant_id")
);

-- AddForeignKey
ALTER TABLE "tenant_invoice_sequences" ADD CONSTRAINT "tenant_invoice_sequences_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
