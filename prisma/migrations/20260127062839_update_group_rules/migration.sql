/*
  Warnings:

  - You are about to drop the column `content` on the `GroupRule` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "GroupRule" DROP COLUMN "content",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 1;
