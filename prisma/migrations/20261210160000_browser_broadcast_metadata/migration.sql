CREATE TABLE "BrowserBroadcast" (
    "id" UUID NOT NULL,
    "broadcasterId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "coverImage" BYTEA,
    "coverMimeType" TEXT,
    "isPublic" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BrowserBroadcast_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BrowserBroadcast_broadcasterId_idx" ON "BrowserBroadcast"("broadcasterId");
