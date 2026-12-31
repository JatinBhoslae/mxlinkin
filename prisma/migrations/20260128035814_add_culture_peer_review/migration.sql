-- CreateTable
CREATE TABLE "CompanyCulture" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "missionStatement" TEXT,
    "valuesStatement" TEXT,
    "diversityScore" DOUBLE PRECISION,
    "inclusivityScore" DOUBLE PRECISION,
    "workLifeBalance" DOUBLE PRECISION,
    "compensationScore" DOUBLE PRECISION,
    "growthScore" DOUBLE PRECISION,
    "workEnvironment" TEXT,
    "avgResponseTime" INTEGER,
    "culturePhotos" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyCulture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyCultureTestimonial" (
    "id" UUID NOT NULL,
    "cultureId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "quote" TEXT NOT NULL,
    "jobTitle" TEXT,
    "isCurrentEmployee" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyCultureTestimonial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentSubmission" (
    "id" UUID NOT NULL,
    "assignmentId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "fileUrl" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "score" DOUBLE PRECISION,
    "feedback" TEXT,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "peerReviewsRequired" INTEGER NOT NULL DEFAULT 2,
    "peerReviewsReceived" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssignmentSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeerReviewSubmission" (
    "id" UUID NOT NULL,
    "submissionId" UUID NOT NULL,
    "reviewerId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "rubricScores" JSONB,
    "feedback" TEXT NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT true,
    "helpfulnessRating" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PeerReviewSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SmartReplyTemplate" (
    "id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "context" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "orderNum" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SmartReplyTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompanyCulture_companyId_key" ON "CompanyCulture"("companyId");

-- CreateIndex
CREATE INDEX "CompanyCulture_companyId_idx" ON "CompanyCulture"("companyId");

-- CreateIndex
CREATE INDEX "CompanyCultureTestimonial_cultureId_idx" ON "CompanyCultureTestimonial"("cultureId");

-- CreateIndex
CREATE INDEX "CompanyCultureTestimonial_userId_idx" ON "CompanyCultureTestimonial"("userId");

-- CreateIndex
CREATE INDEX "AssignmentSubmission_courseId_idx" ON "AssignmentSubmission"("courseId");

-- CreateIndex
CREATE INDEX "AssignmentSubmission_studentId_idx" ON "AssignmentSubmission"("studentId");

-- CreateIndex
CREATE INDEX "AssignmentSubmission_submittedAt_idx" ON "AssignmentSubmission"("submittedAt");

-- CreateIndex
CREATE INDEX "PeerReviewSubmission_submissionId_idx" ON "PeerReviewSubmission"("submissionId");

-- CreateIndex
CREATE INDEX "PeerReviewSubmission_reviewerId_idx" ON "PeerReviewSubmission"("reviewerId");

-- CreateIndex
CREATE INDEX "PeerReviewSubmission_courseId_idx" ON "PeerReviewSubmission"("courseId");

-- CreateIndex
CREATE INDEX "SmartReplyTemplate_category_idx" ON "SmartReplyTemplate"("category");

-- CreateIndex
CREATE INDEX "SmartReplyTemplate_isActive_idx" ON "SmartReplyTemplate"("isActive");

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyCulture" ADD CONSTRAINT "CompanyCulture_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyCultureTestimonial" ADD CONSTRAINT "CompanyCultureTestimonial_cultureId_fkey" FOREIGN KEY ("cultureId") REFERENCES "CompanyCulture"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyCultureTestimonial" ADD CONSTRAINT "CompanyCultureTestimonial_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeerReviewSubmission" ADD CONSTRAINT "PeerReviewSubmission_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "AssignmentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeerReviewSubmission" ADD CONSTRAINT "PeerReviewSubmission_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeerReviewSubmission" ADD CONSTRAINT "PeerReviewSubmission_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
