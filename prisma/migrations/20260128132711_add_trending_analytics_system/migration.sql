/*
  Warnings:

  - You are about to drop the column `engagementScore` on the `TrendingTopic` table. All the data in the column will be lost.
  - You are about to drop the column `hashtag` on the `TrendingTopic` table. All the data in the column will be lost.
  - You are about to drop the column `lastCalculated` on the `TrendingTopic` table. All the data in the column will be lost.
  - You are about to drop the column `trendingRank` on the `TrendingTopic` table. All the data in the column will be lost.
  - Added the required column `category` to the `TrendingTopic` table without a default value. This is not possible if the table is not empty.
  - Added the required column `topic` to the `TrendingTopic` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `TrendingTopic` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TrendStrength" AS ENUM ('WEAK', 'MODERATE', 'STRONG', 'VIRAL');

-- CreateEnum
CREATE TYPE "InfluencerTier" AS ENUM ('MEGA', 'MACRO', 'MID', 'MICRO', 'NANO');

-- CreateEnum
CREATE TYPE "SentimentType" AS ENUM ('POSITIVE', 'NEUTRAL', 'NEGATIVE');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('VIRAL_TREND', 'INFLUENCER_SURGE', 'TREND_PREDICTION');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- DropIndex
DROP INDEX "TrendingTopic_hashtag_idx";

-- DropIndex
DROP INDEX "TrendingTopic_trendingRank_idx";

-- AlterTable
ALTER TABLE "TrendingTopic" DROP COLUMN "engagementScore",
DROP COLUMN "hashtag",
DROP COLUMN "lastCalculated",
DROP COLUMN "trendingRank",
ADD COLUMN     "category" TEXT NOT NULL,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "engagementCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "metricId" UUID,
ADD COLUMN     "momentum" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "peakTime" TIMESTAMP(3),
ADD COLUMN     "relatedHashtags" TEXT[],
ADD COLUMN     "sentimentScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "topic" TEXT NOT NULL,
ADD COLUMN     "trendStrength" "TrendStrength" NOT NULL DEFAULT 'WEAK',
ADD COLUMN     "uniqueUsers" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "viralityScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
ALTER COLUMN "postCount" SET DEFAULT 0;

-- CreateTable
CREATE TABLE "TrendingMetric" (
    "id" UUID NOT NULL,
    "timeframe" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalPosts" INTEGER NOT NULL DEFAULT 0,
    "totalEngagement" INTEGER NOT NULL DEFAULT 0,
    "avgEngagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "uniqueCreators" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrendingMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HashtagMetric" (
    "id" UUID NOT NULL,
    "hashtag" TEXT NOT NULL,
    "postCount" INTEGER NOT NULL DEFAULT 0,
    "engagementCount" INTEGER NOT NULL DEFAULT 0,
    "uniqueUsers" INTEGER NOT NULL DEFAULT 0,
    "growthRate24h" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "growthRate7d" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "viralityScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sentiment" "SentimentType" NOT NULL DEFAULT 'NEUTRAL',
    "topInfluencers" TEXT[],
    "relatedHashtags" TEXT[],
    "peakHours" INTEGER[],
    "avgEngagementScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HashtagMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InfluencerActivity" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tier" "InfluencerTier" NOT NULL,
    "followerCount" INTEGER NOT NULL DEFAULT 0,
    "engagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "postCount24h" INTEGER NOT NULL DEFAULT 0,
    "trendScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "topHashtags" TEXT[],
    "recentTopics" TEXT[],
    "growthRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InfluencerActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrendingPrediction" (
    "id" UUID NOT NULL,
    "topic" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "predictedViralityScore" DOUBLE PRECISION NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "timeframeHours" INTEGER NOT NULL,
    "contributingFactors" TEXT[],
    "estimatedPeakTime" TIMESTAMP(3) NOT NULL,
    "estimatedEngagement" INTEGER NOT NULL,
    "relatedTrends" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrendingPrediction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrendingAlert" (
    "id" UUID NOT NULL,
    "type" "AlertType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actionUrl" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "userId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrendingAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrendingMetric_timeframe_timestamp_idx" ON "TrendingMetric"("timeframe", "timestamp");

-- CreateIndex
CREATE INDEX "TrendingMetric_timestamp_idx" ON "TrendingMetric"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "HashtagMetric_hashtag_key" ON "HashtagMetric"("hashtag");

-- CreateIndex
CREATE INDEX "HashtagMetric_hashtag_idx" ON "HashtagMetric"("hashtag");

-- CreateIndex
CREATE INDEX "HashtagMetric_viralityScore_idx" ON "HashtagMetric"("viralityScore");

-- CreateIndex
CREATE INDEX "HashtagMetric_sentiment_idx" ON "HashtagMetric"("sentiment");

-- CreateIndex
CREATE INDEX "HashtagMetric_updatedAt_idx" ON "HashtagMetric"("updatedAt");

-- CreateIndex
CREATE INDEX "InfluencerActivity_userId_idx" ON "InfluencerActivity"("userId");

-- CreateIndex
CREATE INDEX "InfluencerActivity_trendScore_idx" ON "InfluencerActivity"("trendScore");

-- CreateIndex
CREATE INDEX "InfluencerActivity_tier_idx" ON "InfluencerActivity"("tier");

-- CreateIndex
CREATE INDEX "InfluencerActivity_updatedAt_idx" ON "InfluencerActivity"("updatedAt");

-- CreateIndex
CREATE INDEX "TrendingPrediction_topic_category_idx" ON "TrendingPrediction"("topic", "category");

-- CreateIndex
CREATE INDEX "TrendingPrediction_confidence_idx" ON "TrendingPrediction"("confidence");

-- CreateIndex
CREATE INDEX "TrendingPrediction_estimatedPeakTime_idx" ON "TrendingPrediction"("estimatedPeakTime");

-- CreateIndex
CREATE INDEX "TrendingPrediction_createdAt_idx" ON "TrendingPrediction"("createdAt");

-- CreateIndex
CREATE INDEX "TrendingAlert_userId_isRead_idx" ON "TrendingAlert"("userId", "isRead");

-- CreateIndex
CREATE INDEX "TrendingAlert_type_severity_idx" ON "TrendingAlert"("type", "severity");

-- CreateIndex
CREATE INDEX "TrendingAlert_timestamp_idx" ON "TrendingAlert"("timestamp");

-- CreateIndex
CREATE INDEX "TrendingAlert_topic_idx" ON "TrendingAlert"("topic");

-- CreateIndex
CREATE INDEX "TrendingTopic_topic_category_idx" ON "TrendingTopic"("topic", "category");

-- CreateIndex
CREATE INDEX "TrendingTopic_viralityScore_idx" ON "TrendingTopic"("viralityScore");

-- CreateIndex
CREATE INDEX "TrendingTopic_trendStrength_idx" ON "TrendingTopic"("trendStrength");

-- CreateIndex
CREATE INDEX "TrendingTopic_metricId_idx" ON "TrendingTopic"("metricId");

-- AddForeignKey
ALTER TABLE "TrendingTopic" ADD CONSTRAINT "TrendingTopic_metricId_fkey" FOREIGN KEY ("metricId") REFERENCES "TrendingMetric"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InfluencerActivity" ADD CONSTRAINT "InfluencerActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrendingAlert" ADD CONSTRAINT "TrendingAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
