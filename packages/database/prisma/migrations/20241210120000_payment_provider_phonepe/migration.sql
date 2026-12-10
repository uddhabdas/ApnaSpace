-- Add PhonePe to payment provider enum (PostgreSQL)
ALTER TYPE "PaymentProvider" ADD VALUE IF NOT EXISTS 'PHONEPE';