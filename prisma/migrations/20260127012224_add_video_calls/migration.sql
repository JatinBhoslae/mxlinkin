-- CreateTable
CREATE TABLE "VideoCall" (
    "id" UUID NOT NULL,
    "hostId" UUID NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Video Call',
    "scheduledFor" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "duration" INTEGER NOT NULL DEFAULT 30,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "recordingUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VideoCall_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoCallParticipant" (
    "id" UUID NOT NULL,
    "callId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'PARTICIPANT',
    "joinedAt" TIMESTAMP(3),
    "leftAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoCallParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VideoCall_hostId_idx" ON "VideoCall"("hostId");

-- CreateIndex
CREATE INDEX "VideoCall_scheduledFor_idx" ON "VideoCall"("scheduledFor");

-- CreateIndex
CREATE INDEX "VideoCall_status_idx" ON "VideoCall"("status");

-- CreateIndex
CREATE INDEX "VideoCallParticipant_callId_idx" ON "VideoCallParticipant"("callId");

-- CreateIndex
CREATE INDEX "VideoCallParticipant_userId_idx" ON "VideoCallParticipant"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VideoCallParticipant_callId_userId_key" ON "VideoCallParticipant"("callId", "userId");

-- AddForeignKey
ALTER TABLE "VideoCall" ADD CONSTRAINT "VideoCall_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoCallParticipant" ADD CONSTRAINT "VideoCallParticipant_callId_fkey" FOREIGN KEY ("callId") REFERENCES "VideoCall"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoCallParticipant" ADD CONSTRAINT "VideoCallParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
