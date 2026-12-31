/*
  Warnings:

  - Added the required column `userId` to the `GroupAnnouncement` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "GroupAnnouncement" ADD COLUMN     "isPinned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "userId" UUID NOT NULL;

-- CreateIndex
CREATE INDEX "GroupAnnouncement_userId_idx" ON "GroupAnnouncement"("userId");

-- AddForeignKey
ALTER TABLE "GroupAnnouncement" ADD CONSTRAINT "GroupAnnouncement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
