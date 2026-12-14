-- AL-07 (owner decision 2026-12-12): every customer with vehicles has exactly one default vehicle
-- (shown on C-12, changeable on C-15). The first vehicle becomes the default; removing the default
-- promotes the oldest remaining one (application logic in src/modules/vehicles/routes.ts).
-- No new table, so the fenak_app grants are unchanged.

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN "isDefault" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: the oldest live vehicle of each customer becomes the default.
UPDATE "vehicles" v
SET "isDefault" = true
FROM (
  SELECT DISTINCT ON ("ownerId") "id"
  FROM "vehicles"
  WHERE "deletedAt" IS NULL
  ORDER BY "ownerId", "createdAt" ASC, "id" ASC
) first
WHERE v."id" = first."id";

-- At most one live default per customer. Prisma cannot express a partial index, so it lives only here;
-- keep it if a later `prisma migrate dev` proposes dropping it.
CREATE UNIQUE INDEX "vehicles_one_default_per_owner" ON "vehicles" ("ownerId") WHERE "isDefault" AND "deletedAt" IS NULL;
