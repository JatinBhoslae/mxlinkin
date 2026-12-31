-- Add new fields to Lead model for scoring
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "industry" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "score" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "scoreGrade" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "priority" TEXT;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "buyingSignals" JSONB;
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "lastScoredAt" TIMESTAMP(3);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS "Lead_score_idx" ON "Lead"("score");
CREATE INDEX IF NOT EXISTS "Lead_priority_idx" ON "Lead"("priority");
