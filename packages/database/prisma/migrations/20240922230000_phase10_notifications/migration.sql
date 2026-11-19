-- AlterEnum: Add SMS to NotificationChannel
ALTER TYPE "NotificationChannel" ADD VALUE IF NOT EXISTS 'SMS';

-- AlterEnum: Add PENDING, SENDING, CANCELLED to NotificationStatus
ALTER TYPE "NotificationStatus" ADD VALUE IF NOT EXISTS 'PENDING' BEFORE 'QUEUED';
ALTER TYPE "NotificationStatus" ADD VALUE IF NOT EXISTS 'SENDING' BEFORE 'SENT';
ALTER TYPE "NotificationStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';
COMMIT;

-- CreateTable: notifications
CREATE TABLE IF NOT EXISTS "notifications" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "resident_id" TEXT,
    "type" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT NOT NULL,
    "provider_message_id" TEXT,
    "recipient" TEXT NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "template_key" TEXT,
    "template_vars" JSONB,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "idempotency_key" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "max_retries" INTEGER NOT NULL DEFAULT 3,
    "scheduled_at" TIMESTAMP(3),
    "sent_at" TIMESTAMP(3),
    "failed_at" TIMESTAMP(3),
    "failure_reason" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable: tenant_notification_settings
CREATE TABLE IF NOT EXISTS "tenant_notification_settings" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "whatsapp_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sms_enabled" BOOLEAN NOT NULL DEFAULT false,
    "email_enabled" BOOLEAN NOT NULL DEFAULT false,
    "invoice_reminders" BOOLEAN NOT NULL DEFAULT true,
    "payment_notifications" BOOLEAN NOT NULL DEFAULT true,
    "checkout_notifications" BOOLEAN NOT NULL DEFAULT true,
    "welcome_messages" BOOLEAN NOT NULL DEFAULT true,
    "kyc_notifications" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_notification_settings_pkey" PRIMARY KEY ("id")
);

-- Unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS "idx_notifications_idempotency_key" ON "notifications"("idempotency_key");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_tenant_notification_settings_tenant_id" ON "tenant_notification_settings"("tenant_id");

-- Foreign Keys for notifications
ALTER TABLE "notifications" DROP CONSTRAINT IF EXISTS "notifications_tenant_id_fkey";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notifications" DROP CONSTRAINT IF EXISTS "notifications_resident_id_fkey";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Foreign Keys for tenant_notification_settings
ALTER TABLE "tenant_notification_settings" DROP CONSTRAINT IF EXISTS "tenant_notification_settings_tenant_id_fkey";
ALTER TABLE "tenant_notification_settings" ADD CONSTRAINT "tenant_notification_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Indexes for notifications
CREATE INDEX IF NOT EXISTS "notifications_tenant_id_created_at_idx" ON "notifications"("tenant_id", "created_at");
CREATE INDEX IF NOT EXISTS "notifications_tenant_id_status_idx" ON "notifications"("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "notifications_tenant_id_resident_id_idx" ON "notifications"("tenant_id", "resident_id");
CREATE INDEX IF NOT EXISTS "notifications_tenant_id_type_idx" ON "notifications"("tenant_id", "type");
CREATE INDEX IF NOT EXISTS "notifications_tenant_id_scheduled_at_idx" ON "notifications"("tenant_id", "scheduled_at");
CREATE INDEX IF NOT EXISTS "notifications_entity_type_entity_id_idx" ON "notifications"("entity_type", "entity_id");
