ALTER TABLE "BrowserBroadcast"
  ADD COLUMN "scheduledFor" TIMESTAMP(3),
  ADD COLUMN "scheduledEnd" TIMESTAMP(3),
  ADD COLUMN "startedAt" TIMESTAMP(3);
