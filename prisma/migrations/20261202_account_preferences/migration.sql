CREATE TABLE IF NOT EXISTS "AccountPreferences" (
  "userId" UUID PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "language" TEXT NOT NULL DEFAULT 'en',
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  "emailFrequency" TEXT NOT NULL DEFAULT 'weekly'
);
