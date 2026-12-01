-- Phase 14: Data Architecture, Transactional Outbox, Warehouse Layers & Anomaly Signals

-- 1. outbox_events
CREATE TABLE IF NOT EXISTS "outbox_events" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "event_version" INTEGER NOT NULL DEFAULT 1,
    "tenant_id" TEXT NOT NULL,
    "aggregate_id" TEXT NOT NULL,
    "aggregate_version" INTEGER NOT NULL DEFAULT 1,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "produced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlation_id" TEXT,
    "payload" JSONB NOT NULL,
    "published_at" TIMESTAMP(3),
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "dead_letter" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "outbox_events_event_id_key" ON "outbox_events"("event_id");
CREATE INDEX IF NOT EXISTS "outbox_events_status_published_at_idx" ON "outbox_events"("status", "published_at");
CREATE INDEX IF NOT EXISTS "outbox_events_tenant_id_aggregate_id_idx" ON "outbox_events"("tenant_id", "aggregate_id");

-- 2. warehouse_raw_events
CREATE TABLE IF NOT EXISTS "warehouse_raw_events" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "offset" BIGINT NOT NULL DEFAULT 0,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "warehouse_raw_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "warehouse_raw_events_tenant_id_event_type_idx" ON "warehouse_raw_events"("tenant_id", "event_type");
CREATE INDEX IF NOT EXISTS "warehouse_raw_events_event_id_idx" ON "warehouse_raw_events"("event_id");

-- 3. warehouse_staging_events
CREATE TABLE IF NOT EXISTS "warehouse_staging_events" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "aggregate_id" TEXT NOT NULL,
    "aggregate_version" INTEGER NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL,
    "payload" JSONB NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "warehouse_staging_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "warehouse_staging_events_event_id_key" ON "warehouse_staging_events"("event_id");
CREATE INDEX IF NOT EXISTS "warehouse_staging_events_tenant_id_event_type_idx" ON "warehouse_staging_events"("tenant_id", "event_type");
CREATE INDEX IF NOT EXISTS "warehouse_staging_events_processed_idx" ON "warehouse_staging_events"("processed");

-- 4. dim_tenant
CREATE TABLE IF NOT EXISTS "dim_tenant" (
    "surrogate_key" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "city" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "row_hash" TEXT NOT NULL,
    CONSTRAINT "dim_tenant_pkey" PRIMARY KEY ("surrogate_key")
);

CREATE INDEX IF NOT EXISTS "dim_tenant_tenant_id_is_current_idx" ON "dim_tenant"("tenant_id", "is_current");

-- 5. dim_room
CREATE TABLE IF NOT EXISTS "dim_room" (
    "surrogate_key" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "room_id" TEXT NOT NULL,
    "room_number" TEXT NOT NULL,
    "room_type" TEXT,
    "default_rent_amount" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "row_hash" TEXT NOT NULL,
    CONSTRAINT "dim_room_pkey" PRIMARY KEY ("surrogate_key")
);

CREATE INDEX IF NOT EXISTS "dim_room_tenant_id_room_id_is_current_idx" ON "dim_room"("tenant_id", "room_id", "is_current");

-- 6. dim_bed
CREATE TABLE IF NOT EXISTS "dim_bed" (
    "surrogate_key" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bed_id" TEXT NOT NULL,
    "room_id" TEXT,
    "bed_label" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "row_hash" TEXT NOT NULL,
    CONSTRAINT "dim_bed_pkey" PRIMARY KEY ("surrogate_key")
);

CREATE INDEX IF NOT EXISTS "dim_bed_tenant_id_bed_id_is_current_idx" ON "dim_bed"("tenant_id", "bed_id", "is_current");

-- 7. dim_rent_plan
CREATE TABLE IF NOT EXISTS "dim_rent_plan" (
    "surrogate_key" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rent_amount" BIGINT NOT NULL,
    "deposit_amount" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "row_hash" TEXT NOT NULL,
    CONSTRAINT "dim_rent_plan_pkey" PRIMARY KEY ("surrogate_key")
);

CREATE INDEX IF NOT EXISTS "dim_rent_plan_tenant_id_plan_id_is_current_idx" ON "dim_rent_plan"("tenant_id", "plan_id", "is_current");

-- 8. dim_resident
CREATE TABLE IF NOT EXISTS "dim_resident" (
    "surrogate_key" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "resident_id" TEXT NOT NULL,
    "user_id" TEXT,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "dim_resident_pkey" PRIMARY KEY ("surrogate_key")
);

CREATE UNIQUE INDEX IF NOT EXISTS "dim_resident_tenant_id_resident_id_key" ON "dim_resident"("tenant_id", "resident_id");

-- 9. dim_subscription_plan
CREATE TABLE IF NOT EXISTS "dim_subscription_plan" (
    "surrogate_key" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "monthly_amount" BIGINT NOT NULL,
    "yearly_amount" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "row_hash" TEXT NOT NULL,
    CONSTRAINT "dim_subscription_plan_pkey" PRIMARY KEY ("surrogate_key")
);

CREATE INDEX IF NOT EXISTS "dim_subscription_plan_plan_id_is_current_idx" ON "dim_subscription_plan"("plan_id", "is_current");

-- 10. fact_invoice_issued
CREATE TABLE IF NOT EXISTS "fact_invoice_issued" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "stay_id" TEXT,
    "resident_id" TEXT,
    "total_amount" BIGINT NOT NULL,
    "tax_amount" BIGINT NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "issued_at" TIMESTAMP(3) NOT NULL,
    "due_at" TIMESTAMP(3) NOT NULL,
    "event_id" TEXT NOT NULL,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fact_invoice_issued_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "fact_invoice_issued_tenant_id_invoice_id_key" ON "fact_invoice_issued"("tenant_id", "invoice_id");
CREATE INDEX IF NOT EXISTS "fact_invoice_issued_tenant_id_issued_at_idx" ON "fact_invoice_issued"("tenant_id", "issued_at");

-- 11. fact_payment
CREATE TABLE IF NOT EXISTS "fact_payment" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "stay_id" TEXT,
    "amount" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "method" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "event_id" TEXT NOT NULL,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fact_payment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "fact_payment_tenant_id_payment_id_key" ON "fact_payment"("tenant_id", "payment_id");
CREATE INDEX IF NOT EXISTS "fact_payment_tenant_id_verified_at_idx" ON "fact_payment"("tenant_id", "verified_at");

-- 12. fact_occupancy_daily
CREATE TABLE IF NOT EXISTS "fact_occupancy_daily" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "property_id" TEXT NOT NULL,
    "bed_id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "is_occupied" BOOLEAN NOT NULL,
    "resident_id" TEXT,
    "allocation_id" TEXT,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fact_occupancy_daily_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "fact_occupancy_daily_tenant_id_bed_id_date_key" ON "fact_occupancy_daily"("tenant_id", "bed_id", "date");
CREATE INDEX IF NOT EXISTS "fact_occupancy_daily_tenant_id_date_idx" ON "fact_occupancy_daily"("tenant_id", "date");

-- 13. fact_stay
CREATE TABLE IF NOT EXISTS "fact_stay" (
    "id" TEXT NOT NULL,
    "stay_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "resident_id" TEXT NOT NULL,
    "bed_id" TEXT NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL,
    "ended_at" TIMESTAMP(3),
    "checkout_status" TEXT,
    "deposit_amount" BIGINT NOT NULL DEFAULT 0,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fact_stay_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "fact_stay_tenant_id_stay_id_key" ON "fact_stay"("tenant_id", "stay_id");
CREATE INDEX IF NOT EXISTS "fact_stay_tenant_id_started_at_idx" ON "fact_stay"("tenant_id", "started_at");

-- 14. fact_platform_subscription_payment
CREATE TABLE IF NOT EXISTS "fact_platform_subscription_payment" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "verified_at" TIMESTAMP(3) NOT NULL,
    "event_id" TEXT NOT NULL,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fact_platform_subscription_payment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "fact_platform_subscription_payment_payment_id_key" ON "fact_platform_subscription_payment"("payment_id");
CREATE INDEX IF NOT EXISTS "fact_platform_subscription_payment_tenant_id_verified_at_idx" ON "fact_platform_subscription_payment"("tenant_id", "verified_at");

-- 15. data_quality_logs
CREATE TABLE IF NOT EXISTS "data_quality_logs" (
    "id" TEXT NOT NULL,
    "check_name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "metrics" JSONB NOT NULL,
    "passed" BOOLEAN NOT NULL DEFAULT true,
    "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "data_quality_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "data_quality_logs_check_name_checked_at_idx" ON "data_quality_logs"("check_name", "checked_at");

-- 16. anomaly_signals
CREATE TABLE IF NOT EXISTS "anomaly_signals" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "signal_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "current_value" DOUBLE PRECISION NOT NULL,
    "baseline_value" DOUBLE PRECISION NOT NULL,
    "deviation_pct" DOUBLE PRECISION NOT NULL,
    "message" TEXT NOT NULL,
    "metadata" JSONB,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "detected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "anomaly_signals_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "anomaly_signals_tenant_id_signal_type_resolved_idx" ON "anomaly_signals"("tenant_id", "signal_type", "resolved");
