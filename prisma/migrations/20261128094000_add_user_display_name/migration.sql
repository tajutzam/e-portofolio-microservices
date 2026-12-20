-- Add the account display name without disturbing databases where it was added earlier.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "displayName" TEXT;

-- Backfill from the profile where available; otherwise preserve the username as a fallback.
UPDATE "users" u
SET "displayName" = COALESCE(p."displayName", u."username")
FROM "profiles" p
WHERE p."userId" = u."id"
  AND u."displayName" IS NULL;

UPDATE "users"
SET "displayName" = "username"
WHERE "displayName" IS NULL;
