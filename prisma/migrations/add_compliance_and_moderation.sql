-- Add audit log table for compliance
CREATE TABLE "AuditLog" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" UUID,
  "metadata" JSONB,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- Add GDPR data retention table
CREATE TABLE "DataRetentionPolicy" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "entityType" TEXT NOT NULL,
  "retentionDays" INTEGER NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Add deletion request tracking
CREATE TABLE "DeletionRequest" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "requestedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "scheduledFor" TIMESTAMP NOT NULL,
  "completedAt" TIMESTAMP,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "metadata" JSONB
);

CREATE INDEX "DeletionRequest_userId_idx" ON "DeletionRequest"("userId");
CREATE INDEX "DeletionRequest_status_idx" ON "DeletionRequest"("status");

-- Add moderation queue table
CREATE TABLE "ModerationQueue" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "reportId" UUID REFERENCES "Report"("id") ON DELETE CASCADE,
  "contentType" TEXT NOT NULL,
  "contentId" UUID NOT NULL,
  "priority" TEXT NOT NULL DEFAULT 'medium',
  "assignedTo" UUID REFERENCES "User"("id") ON DELETE SET NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "slaDeadline" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP
);

CREATE INDEX "ModerationQueue_status_idx" ON "ModerationQueue"("status");
CREATE INDEX "ModerationQueue_priority_idx" ON "ModerationQueue"("priority");
CREATE INDEX "ModerationQueue_slaDeadline_idx" ON "ModerationQueue"("slaDeadline");

-- Add event tracking table
CREATE TABLE "AnalyticsEvent" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID REFERENCES "User"("id") ON DELETE SET NULL,
  "sessionId" TEXT,
  "eventType" TEXT NOT NULL,
  "eventName" TEXT NOT NULL,
  "properties" JSONB,
  "timestamp" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "AnalyticsEvent_userId_idx" ON "AnalyticsEvent"("userId");
CREATE INDEX "AnalyticsEvent_eventType_idx" ON "AnalyticsEvent"("eventType");
CREATE INDEX "AnalyticsEvent_timestamp_idx" ON "AnalyticsEvent"("timestamp");

-- Add notification delivery tracking
CREATE TABLE "NotificationDelivery" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "notificationId" UUID NOT NULL REFERENCES "Notification"("id") ON DELETE CASCADE,
  "channel" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "sentAt" TIMESTAMP,
  "deliveredAt" TIMESTAMP,
  "readAt" TIMESTAMP,
  "error" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "NotificationDelivery_notificationId_idx" ON "NotificationDelivery"("notificationId");
CREATE INDEX "NotificationDelivery_channel_idx" ON "NotificationDelivery"("channel");
CREATE INDEX "NotificationDelivery_status_idx" ON "NotificationDelivery"("status");

-- Add calendar integration table
CREATE TABLE "CalendarIntegration" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "provider" TEXT NOT NULL,
  "accessToken" TEXT NOT NULL,
  "refreshToken" TEXT,
  "expiresAt" TIMESTAMP,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "CalendarIntegration_userId_idx" ON "CalendarIntegration"("userId");
CREATE INDEX "CalendarIntegration_provider_idx" ON "CalendarIntegration"("provider");

-- Add ATS integration table
CREATE TABLE "AtsIntegration" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "companyId" UUID REFERENCES "Company"("id") ON DELETE CASCADE,
  "provider" TEXT NOT NULL,
  "apiKey" TEXT NOT NULL,
  "webhookUrl" TEXT,
  "webhookSecret" TEXT,
  "fieldMappings" JSONB,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "lastSyncAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "AtsIntegration_companyId_idx" ON "AtsIntegration"("companyId");
CREATE INDEX "AtsIntegration_provider_idx" ON "AtsIntegration"("provider");
