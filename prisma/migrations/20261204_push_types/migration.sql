ALTER TABLE "NotificationPreference" ADD COLUMN IF NOT EXISTS "pushNetworkUpdates" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "NotificationPreference" ADD COLUMN IF NOT EXISTS "pushLearning" BOOLEAN NOT NULL DEFAULT true;
