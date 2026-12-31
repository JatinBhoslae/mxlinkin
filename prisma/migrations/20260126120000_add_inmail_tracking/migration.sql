-- Add InMail tracking fields to Message model
ALTER TABLE "Message" ADD COLUMN "senderId" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000';
ALTER TABLE "Message" ADD COLUMN "isInMail" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Message" ADD COLUMN "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Create index for InMail tracking
CREATE INDEX "Message_senderId_idx" ON "Message"("senderId");
CREATE INDEX "Message_isInMail_idx" ON "Message"("isInMail");

-- Add foreign key for senderId
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Update existing messages to set senderId from authorId
UPDATE "Message" SET "senderId" = "authorId";

-- Remove default value after migration
ALTER TABLE "Message" ALTER COLUMN "senderId" DROP DEFAULT;
