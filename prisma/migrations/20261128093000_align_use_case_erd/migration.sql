-- Align legacy schema with the ERD while preserving existing records and useful extensions.
CREATE TYPE "ProjectStatus" AS ENUM ('planning', 'active', 'on_hold', 'completed');
CREATE TYPE "Priority" AS ENUM ('low', 'medium', 'high');
CREATE TYPE "Visibility" AS ENUM ('private', 'public');

-- users: retain old display name as username, normalize and make it unique.
ALTER TABLE "User" RENAME TO "users";
ALTER TABLE "users" RENAME COLUMN "name" TO "username";
ALTER TABLE "users" ADD COLUMN "_legacyDisplayName" TEXT;
UPDATE "users" SET "_legacyDisplayName" = "username";
ALTER TABLE "users" ADD COLUMN "displayName" TEXT;
UPDATE "users" SET "displayName" = "_legacyDisplayName";
UPDATE "users"
SET "username" = left(COALESCE(NULLIF(lower(regexp_replace("username", '[^a-zA-Z0-9_]+', '_', 'g')), ''), 'user'), 20)
  || '_' || substr(replace("id", '-', ''), 1, 8);
ALTER TABLE "users" ALTER COLUMN "username" TYPE VARCHAR(30);
ALTER TABLE "users" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "users" RENAME CONSTRAINT "User_pkey" TO "users_pkey";
ALTER INDEX "User_email_key" RENAME TO "users_email_key";
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- profiles
ALTER TABLE "Profile" RENAME TO "profiles";
ALTER TABLE "profiles" RENAME COLUMN "fullName" TO "displayName";
INSERT INTO "profiles" ("id", "userId", "displayName", "createdAt", "updatedAt")
SELECT gen_random_uuid()::TEXT, u."id", COALESCE(NULLIF(BTRIM(u."_legacyDisplayName"), ''), u."username"), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "users" u
WHERE NOT EXISTS (SELECT 1 FROM "profiles" p WHERE p."userId" = u."id");
ALTER TABLE "users" DROP COLUMN "_legacyDisplayName";
ALTER TABLE "profiles" RENAME CONSTRAINT "Profile_pkey" TO "profiles_pkey";
ALTER INDEX "Profile_userId_key" RENAME TO "profiles_userId_key";

-- projects: retain repository URLs and tech stack from the legacy model.
ALTER TABLE "Project" RENAME TO "projects";
ALTER TABLE "projects" RENAME COLUMN "title" TO "name";
ALTER TABLE "projects" ADD COLUMN "status" "ProjectStatus" NOT NULL DEFAULT 'planning';
ALTER TABLE "projects" ADD COLUMN "priority" "Priority" NOT NULL DEFAULT 'medium';
ALTER TABLE "projects" ADD COLUMN "visibility" "Visibility" NOT NULL DEFAULT 'private';
ALTER TABLE "projects" ADD COLUMN "dueDate" TIMESTAMP(3);
ALTER TABLE "projects" ADD COLUMN "completedAt" TIMESTAMP(3);
ALTER TABLE "projects" RENAME CONSTRAINT "Project_pkey" TO "projects_pkey";
ALTER INDEX "Project_userId_idx" RENAME TO "projects_userId_idx";
CREATE INDEX "projects_userId_visibility_idx" ON "projects"("userId", "visibility");

-- tasks
ALTER TABLE "ProjectTask" RENAME TO "tasks";
ALTER TABLE "tasks" ADD COLUMN "description" TEXT;
ALTER TABLE "tasks" ADD COLUMN "priority" "Priority" NOT NULL DEFAULT 'medium';
ALTER TABLE "tasks" ADD COLUMN "completedAt" TIMESTAMP(3);
UPDATE "tasks" SET "completedAt" = COALESCE("updatedAt", "createdAt") WHERE "status" = 'done';
ALTER TABLE "tasks" RENAME CONSTRAINT "ProjectTask_pkey" TO "tasks_pkey";
ALTER INDEX "ProjectTask_projectId_idx" RENAME TO "tasks_projectId_idx";

-- project documents remain supported.
ALTER TABLE "ProjectDocument" RENAME TO "project_documents";
ALTER TABLE "project_documents" RENAME CONSTRAINT "ProjectDocument_pkey" TO "project_documents_pkey";
ALTER INDEX "ProjectDocument_projectId_idx" RENAME TO "project_documents_projectId_idx";

-- articles: migrate published flag to visibility and publishedAt; keep unique slugs.
ALTER TABLE "Article" RENAME TO "articles";
ALTER TABLE "articles" ADD COLUMN "visibility" "Visibility" NOT NULL DEFAULT 'private';
ALTER TABLE "articles" ADD COLUMN "publishedAt" TIMESTAMP(3);
UPDATE "articles" SET "visibility" = 'public', "publishedAt" = COALESCE("updatedAt", "createdAt") WHERE "published" = TRUE;
ALTER TABLE "articles" DROP COLUMN "published";
ALTER TABLE "articles" ALTER COLUMN "slug" DROP NOT NULL;
ALTER TABLE "articles" RENAME CONSTRAINT "Article_pkey" TO "articles_pkey";
ALTER INDEX "Article_userId_idx" RENAME TO "articles_userId_idx";
ALTER INDEX "Article_slug_key" RENAME TO "articles_slug_key";
CREATE INDEX "articles_userId_visibility_idx" ON "articles"("userId", "visibility");

-- albums and photos
ALTER TABLE "Album" RENAME TO "albums";
ALTER TABLE "albums" RENAME COLUMN "title" TO "name";
ALTER TABLE "albums" ADD COLUMN "visibility" "Visibility" NOT NULL DEFAULT 'private';
ALTER TABLE "albums" RENAME CONSTRAINT "Album_pkey" TO "albums_pkey";
ALTER INDEX "Album_userId_idx" RENAME TO "albums_userId_idx";
CREATE INDEX "albums_userId_visibility_idx" ON "albums"("userId", "visibility");
ALTER TABLE "Photo" RENAME TO "photos";
ALTER TABLE "photos" RENAME CONSTRAINT "Photo_pkey" TO "photos_pkey";
ALTER INDEX "Photo_albumId_idx" RENAME TO "photos_albumId_idx";

-- password reset tokens
ALTER TABLE "PasswordResetToken" RENAME TO "password_reset_tokens";
ALTER TABLE "password_reset_tokens" RENAME CONSTRAINT "PasswordResetToken_pkey" TO "password_reset_tokens_pkey";
ALTER INDEX "PasswordResetToken_tokenHash_key" RENAME TO "password_reset_tokens_tokenHash_key";
ALTER INDEX "PasswordResetToken_userId_idx" RENAME TO "password_reset_tokens_userId_idx";

-- rename foreign-key constraints to match the mapped table names.
ALTER TABLE "password_reset_tokens" RENAME CONSTRAINT "PasswordResetToken_userId_fkey" TO "password_reset_tokens_userId_fkey";
ALTER TABLE "profiles" RENAME CONSTRAINT "Profile_userId_fkey" TO "profiles_userId_fkey";
ALTER TABLE "projects" RENAME CONSTRAINT "Project_userId_fkey" TO "projects_userId_fkey";
ALTER TABLE "tasks" RENAME CONSTRAINT "ProjectTask_projectId_fkey" TO "tasks_projectId_fkey";
ALTER TABLE "project_documents" RENAME CONSTRAINT "ProjectDocument_projectId_fkey" TO "project_documents_projectId_fkey";
ALTER TABLE "articles" RENAME CONSTRAINT "Article_userId_fkey" TO "articles_userId_fkey";
ALTER TABLE "albums" RENAME CONSTRAINT "Album_userId_fkey" TO "albums_userId_fkey";
ALTER TABLE "photos" RENAME CONSTRAINT "Photo_albumId_fkey" TO "photos_albumId_fkey";
