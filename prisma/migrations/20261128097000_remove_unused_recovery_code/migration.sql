DROP INDEX IF EXISTS "users_recoveryCodeHash_key";
ALTER TABLE "users" DROP COLUMN IF EXISTS "recoveryCodeHash";
