-- AlterTable
ALTER TABLE "resident_kyc" ADD COLUMN "consent_given_at" TIMESTAMP(3),
ADD COLUMN "consent_version" TEXT,
ADD COLUMN "consent_ip" TEXT;
