-- QA: preserve existing preferences and add account-scoped draft storage.
ALTER TABLE "PrivacySettings" ADD COLUMN IF NOT EXISTS "extraPreferences" JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE IF NOT EXISTS "PersonalPostDraft" (
  "userId" UUID PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "content" TEXT NOT NULL,
  "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
