-- CreateTable
CREATE TABLE "TrendingTopic" (
    "id" UUID NOT NULL,
    "hashtag" TEXT NOT NULL,
    "postCount" INTEGER NOT NULL,
    "engagementScore" INTEGER NOT NULL,
    "trendingRank" INTEGER NOT NULL,
    "lastCalculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrendingTopic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrendingTopic_trendingRank_idx" ON "TrendingTopic"("trendingRank");

-- CreateIndex
CREATE INDEX "TrendingTopic_hashtag_idx" ON "TrendingTopic"("hashtag");
