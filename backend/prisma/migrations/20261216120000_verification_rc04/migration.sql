-- S4 (RC-04, GAP-10): fixed rejection reasons, re-upload only what failed, tampering / duplicate lock,
-- and a verification history kept for every decision. Additive: existing columns and rows are unchanged.

-- CreateEnum
CREATE TYPE "RejectionCode" AS ENUM ('UNREADABLE_BLURRY', 'EXPIRED', 'NAME_MISMATCH', 'FACE_MISMATCH', 'SUSPECTED_TAMPERING', 'DUPLICATE_DOCUMENT', 'MISSING_DOCUMENT', 'OTHER');

-- AlterTable
ALTER TABLE "mechanic_profiles" ADD COLUMN "rejectionCode" "RejectionCode",
ADD COLUMN "failedDocTypes" "DocumentType"[] DEFAULT ARRAY[]::"DocumentType"[],
ADD COLUMN "resubmissionLocked" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "verification_reviews" (
    "id" UUID NOT NULL,
    "mechanicId" UUID NOT NULL,
    "adminId" UUID NOT NULL,
    "decision" "VerificationStatus" NOT NULL,
    "rejectionCode" "RejectionCode",
    "note" VARCHAR(300),
    "failedDocTypes" "DocumentType"[] DEFAULT ARRAY[]::"DocumentType"[],
    "checklist" JSONB,
    "documentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "verification_reviews_mechanicId_decidedAt_idx" ON "verification_reviews"("mechanicId", "decidedAt");

-- AddForeignKey
ALTER TABLE "verification_reviews" ADD CONSTRAINT "verification_reviews_mechanicId_fkey" FOREIGN KEY ("mechanicId") REFERENCES "mechanic_profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- History rows are evidence of each decision (GAP-10): never updated (same rule as status_history).
CREATE TRIGGER verification_reviews_no_update
  BEFORE UPDATE ON "verification_reviews"
  FOR EACH ROW EXECUTE FUNCTION fenak_refuse_modification();
