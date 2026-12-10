CREATE TABLE IF NOT EXISTS "platform_cities" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "state" TEXT,
    "country" TEXT NOT NULL DEFAULT 'IN',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "platform_cities_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "platform_cities_slug_key" ON "platform_cities"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "platform_cities_name_key" ON "platform_cities"("name");
CREATE INDEX IF NOT EXISTS "platform_cities_active_sort_order_idx" ON "platform_cities"("active", "sort_order");

INSERT INTO "platform_cities" ("id", "name", "slug", "state", "sort_order", "active", "updated_at")
VALUES
  ('pcity-bengaluru', 'Bengaluru', 'bengaluru', 'Karnataka', 1, true, CURRENT_TIMESTAMP),
  ('pcity-hyderabad', 'Hyderabad', 'hyderabad', 'Telangana', 2, true, CURRENT_TIMESTAMP),
  ('pcity-pune', 'Pune', 'pune', 'Maharashtra', 3, true, CURRENT_TIMESTAMP),
  ('pcity-mumbai', 'Mumbai', 'mumbai', 'Maharashtra', 4, true, CURRENT_TIMESTAMP),
  ('pcity-delhi-ncr', 'Delhi NCR', 'delhi-ncr', 'Delhi', 5, true, CURRENT_TIMESTAMP),
  ('pcity-chennai', 'Chennai', 'chennai', 'Tamil Nadu', 6, true, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;