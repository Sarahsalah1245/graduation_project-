-- 2026-12-12 team decisions:
--  * IMP-34: Android only, customer social sign-in is Google only; the APPLE provider is removed.
--    Refuses to run if any account still uses it (none can exist: Apple was never offered outside tests).
--  * IMP-35: Vendor and Listing (Revision 4, M12) for the basic parts listing of the demo.
--  * IMP-08: one-time admin MFA recovery codes (keyed SHA-256).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "users" WHERE "authProvider"::text = 'APPLE') THEN
    RAISE EXCEPTION 'APPLE accounts exist: migrate them before removing the provider (IMP-34)';
  END IF;
END $$;

-- CreateEnum
CREATE TYPE "VendorStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');

-- AlterEnum
CREATE TYPE "AuthProvider_new" AS ENUM ('PHONE', 'GOOGLE');
-- The phone rule (20261211120000) compares with the enum: drop it during the type change, then restore it.
ALTER TABLE "users" DROP CONSTRAINT "users_phone_required_for_phone_accounts";
ALTER TABLE "public"."users" ALTER COLUMN "authProvider" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "authProvider" TYPE "AuthProvider_new" USING ("authProvider"::text::"AuthProvider_new");
ALTER TYPE "AuthProvider" RENAME TO "AuthProvider_old";
ALTER TYPE "AuthProvider_new" RENAME TO "AuthProvider";
DROP TYPE "public"."AuthProvider_old";
ALTER TABLE "users" ALTER COLUMN "authProvider" SET DEFAULT 'PHONE';
ALTER TABLE "users" ADD CONSTRAINT "users_phone_required_for_phone_accounts"
  CHECK ("phone" IS NOT NULL OR "authProvider" <> 'PHONE');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "mfaRecoveryCodes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "vendors" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "legalName" VARCHAR(120) NOT NULL,
    "commercialRegisterNo" VARCHAR(40),
    "taxCardNo" VARCHAR(40),
    "address" VARCHAR(200),
    "district" VARCHAR(60),
    "status" "VendorStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" VARCHAR(300),
    "avgRating" DECIMAL(3,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listings" (
    "id" UUID NOT NULL,
    "vendorId" UUID NOT NULL,
    "partId" UUID NOT NULL,
    "brand" VARCHAR(60),
    "partNumber" VARCHAR(60),
    "condition" VARCHAR(20) NOT NULL DEFAULT 'new',
    "priceEgp" INTEGER NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vendors_userId_key" ON "vendors"("userId");

-- CreateIndex
CREATE INDEX "listings_partId_active_idx" ON "listings"("partId", "active");

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_partId_fkey" FOREIGN KEY ("partId") REFERENCES "parts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- BR-V2 data rules: prices are positive, stock is never negative.
ALTER TABLE "listings" ADD CONSTRAINT "listings_price_positive" CHECK ("priceEgp" > 0);
ALTER TABLE "listings" ADD CONSTRAINT "listings_stock_non_negative" CHECK ("stock" >= 0);
