-- CreateTable
CREATE TABLE "LiveWorkshop" (
    "id" UUID NOT NULL,
    "hostId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "maxAttendees" INTEGER NOT NULL DEFAULT 100,
    "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "category" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isRecorded" BOOLEAN NOT NULL DEFAULT false,
    "recordingUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "meetingLink" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LiveWorkshop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkshopAttendee" (
    "workshopId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attended" BOOLEAN NOT NULL DEFAULT false,
    "rating" INTEGER,
    "feedback" TEXT,

    CONSTRAINT "WorkshopAttendee_pkey" PRIMARY KEY ("workshopId","userId")
);

-- CreateIndex
CREATE INDEX "LiveWorkshop_hostId_idx" ON "LiveWorkshop"("hostId");

-- CreateIndex
CREATE INDEX "LiveWorkshop_scheduledFor_idx" ON "LiveWorkshop"("scheduledFor");

-- CreateIndex
CREATE INDEX "LiveWorkshop_status_idx" ON "LiveWorkshop"("status");

-- CreateIndex
CREATE INDEX "LiveWorkshop_category_idx" ON "LiveWorkshop"("category");

-- CreateIndex
CREATE INDEX "WorkshopAttendee_workshopId_idx" ON "WorkshopAttendee"("workshopId");

-- CreateIndex
CREATE INDEX "WorkshopAttendee_userId_idx" ON "WorkshopAttendee"("userId");

-- AddForeignKey
ALTER TABLE "LiveWorkshop" ADD CONSTRAINT "LiveWorkshop_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkshopAttendee" ADD CONSTRAINT "WorkshopAttendee_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "LiveWorkshop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkshopAttendee" ADD CONSTRAINT "WorkshopAttendee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
