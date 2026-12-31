-- QA: new consent-based personal post collaborations; no changes to existing posts.
CREATE TABLE IF NOT EXISTS "PostCollaboration" ("postId" UUID NOT NULL REFERENCES "Post"("id") ON DELETE CASCADE, "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE, "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','ACCEPTED','DECLINED','WITHDRAWN')), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY ("postId","userId"));
CREATE INDEX IF NOT EXISTS "PostCollaboration_userId_status_idx" ON "PostCollaboration"("userId","status");
