-- AlterTable
ALTER TABLE "users" ADD COLUMN     "firebaseUid" VARCHAR(128),
ALTER COLUMN "phone" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "users_firebaseUid_key" ON "users"("firebaseUid");


-- RC-01 / SD-02: only a Google/Apple account may exist without a phone (until its one-time OTP);
-- phone + password accounts always have one.
ALTER TABLE "users" ADD CONSTRAINT "users_phone_required_for_phone_accounts"
  CHECK ("phone" IS NOT NULL OR "authProvider" <> 'PHONE');
