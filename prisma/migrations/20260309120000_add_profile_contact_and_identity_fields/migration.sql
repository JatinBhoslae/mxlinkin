-- AlterTable
ALTER TABLE "Profile"
ADD COLUMN "pronouns" TEXT,
ADD COLUMN "industry" TEXT,
ADD COLUMN "currentPosition" TEXT,
ADD COLUMN "company" TEXT,
ADD COLUMN "website" TEXT,
ADD COLUMN "contactEmail" TEXT,
ADD COLUMN "contactPhone" TEXT,
ADD COLUMN "instantMessaging" TEXT,
ADD COLUMN "address" TEXT,
ADD COLUMN "city" TEXT,
ADD COLUMN "state" TEXT,
ADD COLUMN "country" TEXT,
ADD COLUMN "zipCode" TEXT,
ADD COLUMN "birthday" TIMESTAMP(3),
ADD COLUMN "services" TEXT[] DEFAULT ARRAY[]::TEXT[];
