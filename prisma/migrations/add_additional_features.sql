-- Additional tables for new features

-- Group Events
CREATE TABLE "GroupEvent" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "groupId" UUID NOT NULL REFERENCES "Group"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "startTime" TIMESTAMP NOT NULL,
  "endTime" TIMESTAMP NOT NULL,
  "location" TEXT,
  "isVirtual" BOOLEAN NOT NULL DEFAULT false,
  "meetingUrl" TEXT,
  "createdBy" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "GroupEvent_groupId_idx" ON "GroupEvent"("groupId");
CREATE INDEX "GroupEvent_startTime_idx" ON "GroupEvent"("startTime");

-- Event Attendees
CREATE TABLE "EventAttendee" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "eventId" UUID NOT NULL REFERENCES "GroupEvent"("id") ON DELETE CASCADE,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "status" TEXT NOT NULL DEFAULT 'ATTENDING',
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("eventId", "userId")
);

CREATE INDEX "EventAttendee_eventId_idx" ON "EventAttendee"("eventId");
CREATE INDEX "EventAttendee_userId_idx" ON "EventAttendee"("userId");

-- Intent Signals
CREATE TABLE "IntentSignal" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "leadId" UUID REFERENCES "Lead"("id") ON DELETE CASCADE,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "signals" JSONB NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "IntentSignal_leadId_idx" ON "IntentSignal"("leadId");
CREATE INDEX "IntentSignal_userId_idx" ON "IntentSignal"("userId");

-- User Devices
CREATE TABLE "UserDevice" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "deviceType" TEXT NOT NULL,
  "browser" TEXT NOT NULL,
  "os" TEXT NOT NULL,
  "ipAddress" TEXT,
  "lastActiveAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("userId", "deviceType", "browser", "os")
);

CREATE INDEX "UserDevice_userId_idx" ON "UserDevice"("userId");

-- User Sessions
CREATE TABLE "UserSession" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "token" TEXT NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "UserSession_userId_idx" ON "UserSession"("userId");
CREATE INDEX "UserSession_token_idx" ON "UserSession"("token");

-- Quiz (if not exists)
CREATE TABLE IF NOT EXISTS "Quiz" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "lessonId" UUID REFERENCES "Lesson"("id") ON DELETE CASCADE,
  "questions" JSONB NOT NULL,
  "passingScore" DECIMAL(3,2) DEFAULT 0.7,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
