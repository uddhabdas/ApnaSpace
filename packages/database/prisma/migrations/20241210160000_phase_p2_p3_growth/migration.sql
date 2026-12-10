CREATE TYPE "LeadStatus" AS ENUM ('INQUIRY', 'VISIT_SCHEDULED', 'TOKEN_PENDING', 'TOKEN_PAID', 'CHECKIN', 'LOST');
CREATE TYPE "CommunityPostKind" AS ENUM ('ANNOUNCEMENT', 'POLL', 'NOTICE');

ALTER TABLE "tenant_settings" ADD COLUMN IF NOT EXISTS "gstin" TEXT;
ALTER TABLE "tenant_settings" ADD COLUMN IF NOT EXISTS "legal_name" TEXT;
ALTER TABLE "tenant_settings" ADD COLUMN IF NOT EXISTS "default_sac_code" TEXT DEFAULT '996311';
ALTER TABLE "tenant_settings" ADD COLUMN IF NOT EXISTS "default_gst_rate_bps" INTEGER NOT NULL DEFAULT 1800;
ALTER TABLE "tenant_settings" ADD COLUMN IF NOT EXISTS "token_booking_amount_paise" INTEGER NOT NULL DEFAULT 500000;

CREATE TABLE IF NOT EXISTS "leads" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "property_id" TEXT,
    "bed_id" TEXT,
    "profile_slug" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "message" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'INQUIRY',
    "visit_scheduled_at" TIMESTAMP(3),
    "move_in_date" TIMESTAMP(3),
    "token_amount_paise" INTEGER,
    "token_payment_id" TEXT,
    "source" TEXT NOT NULL DEFAULT 'WEB',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "leads_tenant_id_status_idx" ON "leads"("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "leads_tenant_id_created_at_idx" ON "leads"("tenant_id", "created_at");
ALTER TABLE "leads" ADD CONSTRAINT "leads_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "community_posts" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "author_user_id" TEXT,
    "kind" "CommunityPostKind" NOT NULL DEFAULT 'ANNOUNCEMENT',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "poll_options" JSONB,
    "poll_ends_at" TIMESTAMP(3),
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_posts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "community_posts_tenant_id_created_at_idx" ON "community_posts"("tenant_id", "created_at");
ALTER TABLE "community_posts" ADD CONSTRAINT "community_posts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "community_poll_votes" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "post_id" TEXT NOT NULL,
    "resident_id" TEXT NOT NULL,
    "option_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_poll_votes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "community_poll_votes_post_id_resident_id_key" ON "community_poll_votes"("post_id", "resident_id");
CREATE INDEX IF NOT EXISTS "community_poll_votes_tenant_id_post_id_idx" ON "community_poll_votes"("tenant_id", "post_id");
ALTER TABLE "community_poll_votes" ADD CONSTRAINT "community_poll_votes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "community_poll_votes" ADD CONSTRAINT "community_poll_votes_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "community_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "community_poll_votes" ADD CONSTRAINT "community_poll_votes_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "push_subscriptions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");
CREATE INDEX IF NOT EXISTS "push_subscriptions_user_id_idx" ON "push_subscriptions"("user_id");
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;