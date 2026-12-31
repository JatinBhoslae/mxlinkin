-- CreateTable SavedCandidate
CREATE TABLE "SavedCandidate" (
    "id" UUID NOT NULL,
    "candidateId" UUID NOT NULL,
    "recruiterId" UUID NOT NULL,
    "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "SavedCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable RecruiterPreferences
CREATE TABLE "RecruiterPreferences" (
    "id" UUID NOT NULL,
    "recruiterId" UUID NOT NULL,
    "company" TEXT,
    "department" TEXT,
    "locations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "experienceMinYears" INTEGER NOT NULL DEFAULT 0,
    "experienceMaxYears" INTEGER,
    "jobTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruiterPreferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SavedCandidate_candidateId_recruiterId_key" ON "SavedCandidate"("candidateId", "recruiterId");

-- CreateIndex
CREATE INDEX "SavedCandidate_recruiterId_idx" ON "SavedCandidate"("recruiterId");

-- CreateIndex
CREATE INDEX "SavedCandidate_candidateId_idx" ON "SavedCandidate"("candidateId");

-- CreateIndex
CREATE INDEX "SavedCandidate_savedAt_idx" ON "SavedCandidate"("savedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RecruiterPreferences_recruiterId_key" ON "RecruiterPreferences"("recruiterId");

-- CreateIndex
CREATE INDEX "RecruiterPreferences_recruiterId_idx" ON "RecruiterPreferences"("recruiterId");

-- AddForeignKey
ALTER TABLE "SavedCandidate" ADD CONSTRAINT "SavedCandidate_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedCandidate" ADD CONSTRAINT "SavedCandidate_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruiterPreferences" ADD CONSTRAINT "RecruiterPreferences_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
