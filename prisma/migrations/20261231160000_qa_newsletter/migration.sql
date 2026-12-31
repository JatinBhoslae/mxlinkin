-- QA: additive newsletter metadata and subscriber tables. Existing legacy subscriptions are untouched.
CREATE TABLE "QaNewsletter" (
 "id" UUID NOT NULL PRIMARY KEY,
 "ownerId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
 "title" TEXT NOT NULL,
 "description" TEXT NOT NULL,
 "frequency" TEXT NOT NULL,
 "coverImage" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "QaNewsletter_ownerId_idx" ON "QaNewsletter"("ownerId");
CREATE TABLE "QaNewsletterSubscription" (
 "newsletterId" UUID NOT NULL REFERENCES "QaNewsletter"("id") ON DELETE CASCADE,
 "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("newsletterId","userId")
);
CREATE INDEX "QaNewsletterSubscription_userId_idx" ON "QaNewsletterSubscription"("userId");

-- QA: restore selected collaborators with private drafts.
ALTER TABLE "PersonalPostDraft" ADD COLUMN "collaboratorIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
