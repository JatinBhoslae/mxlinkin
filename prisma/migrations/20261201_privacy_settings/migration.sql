CREATE TABLE IF NOT EXISTS "PrivacySettings" (
  "userId" UUID PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "profileVisibility" TEXT NOT NULL DEFAULT 'public' CHECK ("profileVisibility" IN ('public', 'connections', 'private')),
  "showConnectionsToOthers" BOOLEAN NOT NULL DEFAULT true,
  "showLastNameOnly" BOOLEAN NOT NULL DEFAULT false,
  "allowMessagesFromAnyone" BOOLEAN NOT NULL DEFAULT false,
  "showProfileViewers" BOOLEAN NOT NULL DEFAULT true,
  "appearsInSearch" BOOLEAN NOT NULL DEFAULT true,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
