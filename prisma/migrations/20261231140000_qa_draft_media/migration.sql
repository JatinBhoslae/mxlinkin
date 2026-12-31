-- QA: additive draft attachment references and schedule; existing drafts remain intact.
ALTER TABLE "PersonalPostDraft" ADD COLUMN IF NOT EXISTS "mediaIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "PersonalPostDraft" ADD COLUMN IF NOT EXISTS "scheduledFor" TEXT;
