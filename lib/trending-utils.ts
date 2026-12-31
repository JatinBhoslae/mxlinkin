/**
 * Influencer & Hashtag Trending System Utilities
 * Advanced trending analysis, influencer tracking, and predictive analytics
 */

export type TrendingMetricType = 'HASHTAG' | 'INFLUENCER' | 'TOPIC' | 'COMPANY' | 'SKILL'
export type TrendDirection = 'UP' | 'DOWN' | 'STABLE'
export type TrendingTimeframe = '1H' | '24H' | '7D' | '30D'
export type InfluencerTier = 'MEGA' | 'MACRO' | 'MID' | 'MICRO' | 'NANO'

export interface TrendingMetric {
  id: string
  type: TrendingMetricType
  name: string
  displayName: string
  currentRank: number
  previousRank?: number
  rankChange: number
  velocity: number // posts/hour
  momentum: number // -100 to +100
  postsLastHour: number
  postsLastDay: number
  postsLastWeek: number
  engagementScore: number
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'
  trendingSince: string
  peakAt?: string
  predictedPeakTime?: string
  direction: TrendDirection
  trendStrength: 'WEAK' | 'MODERATE' | 'STRONG' | 'VIRAL'
  virality: number // 0-100
}

export interface Influencer {
  id: string
  userId: string
  name: string
  headline: string
  avatar?: string
  followerCount: number
  followingCount: number
  postCount: number
  engagementRate: number
  tier: InfluencerTier
  topics: string[]
  averagePostsPerDay: number
  averageLikesPerPost: number
  averageCommentsPerPost: number
  averageSharesPerPost: number
  lastPostAt: string
  joinedAt: string
}

export interface InfluencerTrendingActivity {
  influencerId: string
  influencer: Influencer
  recentPosts: number
  engagementTrend: number // percentage change
  followerGrowth: number // percentage change
  topHashtags: string[]
  topicsSpoken: string[]
  engagement: {
    likes: number
    comments: number
    shares: number
    saves: number
    average: number
  }
  trendScore: number // 0-100
  influence: number // 0-100
  reach: number
  lastUpdated: string
}

export interface HashtagMetrics {
  id: string
  hashtag: string
  displayName: string
  currentRank: number
  previousRank?: number
  rankChange: number
  postsLastHour: number
  postsLastDay: number
  postsLastWeek: number
  totalPosts: number
  uniqueUsers: number
  uniqueInfluencers: number
  engagementScore: number
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'
  sentimentBreakdown: {
    positive: number
    neutral: number
    negative: number
  }
  velocity: number // posts/hour
  momentum: number // -100 to +100
  growth: number // percentage 24h vs 7d
  trendingSince: string
  trendStrength: 'WEAK' | 'MODERATE' | 'STRONG' | 'VIRAL'
  virality: number // 0-100
  direction: TrendDirection
  topInfluencers: Influencer[]
  relatedHashtags: string[]
  predictedDecline?: string
}

export interface TrendingPrediction {
  id: string
  itemId: string
  itemType: TrendingMetricType
  itemName: string
  predictedTrend: 'RISE' | 'PEAK' | 'DECLINE' | 'STABLE'
  confidence: number // 0-100
  predictedPeakTime: string
  estimatedPeakRank: number
  estimatedEngagement: number
  factors: PredictionFactor[]
  generatedAt: string
}

export interface PredictionFactor {
  factor: string
  impact: number // -100 to +100
  description: string
}

export interface InfluencerMatch {
  influencer: Influencer
  matchScore: number // 0-100
  reasons: string[]
  engagement: number
  followerRelevance: number
  topicAlignment: number
}

export interface TrendingTimeSeries {
  timestamp: string
  posts: number
  engagement: number
  uniqueUsers: number
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'
}

export interface CompetitiveAnalysis {
  item: string
  itemType: TrendingMetricType
  competitorItems: string[]
  marketShare: number // percentage
  relativePerformance: number
  growthComparison: number // vs competitors
}

export interface TrendingReport {
  id: string
  generatedAt: string
  timeframe: TrendingTimeframe
  topTrends: TrendingMetric[]
  risingTrends: TrendingMetric[]
  decayingTrends: TrendingMetric[]
  topInfluencers: InfluencerTrendingActivity[]
  predictions: TrendingPrediction[]
  sentiment: {
    overall: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'
    breakdown: Record<string, number>
  }
  metrics: {
    totalPosts: number
    totalEngagement: number
    averageEngagementRate: number
    uniqueCreators: number
  }
}

export interface TrendingAlert {
  id: string
  type: 'TRENDING' | 'VIRAL' | 'DECLINING' | 'ANOMALY'
  item: string
  itemType: TrendingMetricType
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  message: string
  createdAt: string
  acknowledgedAt?: string
}

/**
 * Calculate virality score (0-100)
 */
export function calculateVirality(
  postsLastHour: number,
  velocity: number,
  engagementScore: number,
  uniqueUsers: number
): number {
  let score = 0

  // Velocity component (0-40)
  score += Math.min(velocity * 4, 40)

  // Engagement component (0-30)
  score += Math.min((engagementScore / 100) * 30, 30)

  // Reach component (0-30)
  const reachScore = Math.min(uniqueUsers / 100, 30)
  score += reachScore

  return Math.min(100, Math.round(score))
}

/**
 * Calculate trend strength
 */
export function calculateTrendStrength(
  velocity: number,
  postsLastDay: number,
  engagementScore: number,
  virality: number
): 'WEAK' | 'MODERATE' | 'STRONG' | 'VIRAL' {
  const score = (velocity * 0.2 + (postsLastDay / 100) * 0.3 + (engagementScore / 100) * 0.3 + (virality / 100) * 0.2) * 100

  if (virality > 80) return 'VIRAL'
  if (score > 75) return 'STRONG'
  if (score > 40) return 'MODERATE'
  return 'WEAK'
}

/**
 * Calculate momentum (-100 to +100)
 */
export function calculateMomentum(
  previousRank: number | undefined,
  currentRank: number,
  velocityChange: number,
  engagementChange: number
): number {
  let momentum = 0

  // Rank change momentum
  if (previousRank !== undefined) {
    const rankChange = previousRank - currentRank
    momentum += Math.min(rankChange * 10, 50)
  }

  // Velocity change momentum
  momentum += Math.min(velocityChange * 5, 30)

  // Engagement change momentum
  momentum += Math.min(engagementChange / 100, 20)

  return Math.min(100, Math.max(-100, momentum))
}

/**
 * Calculate influencer tier
 */
export function calculateInfluencerTier(followerCount: number): InfluencerTier {
  if (followerCount >= 1000000) return 'MEGA'
  if (followerCount >= 100000) return 'MACRO'
  if (followerCount >= 10000) return 'MID'
  if (followerCount >= 1000) return 'MICRO'
  return 'NANO'
}

/**
 * Get influencer tier display
 */
export function getInfluencerTierDisplay(
  tier: InfluencerTier
): { label: string; color: string; icon: string } {
  const displays: Record<InfluencerTier, { label: string; color: string; icon: string }> = {
    MEGA: { label: 'Mega Influencer', color: 'bg-red-100 text-red-700', icon: '🌟' },
    MACRO: { label: 'Macro Influencer', color: 'bg-purple-100 text-purple-700', icon: '⭐' },
    MID: { label: 'Mid-Tier Influencer', color: 'bg-blue-100 text-blue-700', icon: '✨' },
    MICRO: { label: 'Micro Influencer', color: 'bg-green-100 text-green-700', icon: '💫' },
    NANO: { label: 'Nano Influencer', color: 'bg-gray-100 text-gray-700', icon: '✦' },
  }
  return displays[tier]
}

/**
 * Predict trending peak
 */
export function predictTrendingPeak(
  timeSeries: TrendingTimeSeries[],
  currentMomentum: number,
  currentVelocity: number
): { peakTime: string; peakRank: number; confidence: number } {
  // Simplified prediction - would use ML in production
  const recentGrowth = timeSeries.slice(-3).reduce((sum, ts) => sum + ts.posts, 0)
  const confidence = Math.min(Math.abs(currentMomentum), 95)

  const hoursToEstimatedPeak = currentMomentum > 50 ? Math.ceil(24 / (currentVelocity + 1)) : 48

  const peakTime = new Date(Date.now() + hoursToEstimatedPeak * 60 * 60 * 1000).toISOString()

  return {
    peakTime,
    peakRank: 1,
    confidence: Math.round(confidence),
  }
}

/**
 * Detect anomalies in trending data
 */
export function detectAnomalies(current: TrendingMetric, historical: TrendingMetric[]): string[] {
  const anomalies: string[] = []

  const avgVelocity = historical.reduce((sum, m) => sum + m.velocity, 0) / historical.length
  if (current.velocity > avgVelocity * 3) {
    anomalies.push('Unusual spike in posting velocity')
  }

  if (current.virality > 90) {
    anomalies.push('Approaching viral status')
  }

  if (current.momentum < -80) {
    anomalies.push('Sharp decline in momentum')
  }

  return anomalies
}

/**
 * Calculate engagement rate for content
 */
export function calculateEngagementRate(
  likes: number,
  comments: number,
  shares: number,
  saves: number,
  impressions: number
): number {
  if (impressions === 0) return 0
  const totalEngagement = likes + comments * 2 + shares * 3 + saves
  return Math.round((totalEngagement / impressions) * 10000) / 100
}

/**
 * Match influencers to trending topic
 */
export function matchInfluencersToTrend(
  influencers: Influencer[],
  trendTopics: string[],
  trendHashtags: string[]
): InfluencerMatch[] {
  return influencers
    .map((influencer) => {
      let matchScore = 0

      // Topic alignment
      const topicMatches = trendTopics.filter((topic) => influencer.topics.includes(topic)).length
      matchScore += topicMatches * 20

      // Engagement relevance
      matchScore += Math.min(influencer.engagementRate * 100, 30)

      // Recent activity boost
      const hoursAgo = (Date.now() - new Date(influencer.lastPostAt).getTime()) / (1000 * 60 * 60)
      if (hoursAgo < 24) matchScore += 10

      // Follower relevance
      matchScore += Math.min((influencer.followerCount / 100000) * 20, 20)

      return {
        influencer,
        matchScore: Math.min(100, matchScore),
        reasons: [
          topicMatches > 0 ? `Covers ${topicMatches} trending topics` : '',
          hoursAgo < 24 ? 'Recently active' : '',
          influencer.engagementRate > 0.05 ? 'High engagement rate' : '',
        ].filter(Boolean),
        engagement: influencer.engagementRate,
        followerRelevance: Math.min((influencer.followerCount / 100000) * 100, 100),
        topicAlignment: (topicMatches / Math.max(trendTopics.length, 1)) * 100,
      }
    })
    .sort((a, b) => b.matchScore - a.matchScore)
}

/**
 * Generate trending report
 */
export function generateTrendingReport(
  topTrends: TrendingMetric[],
  risingTrends: TrendingMetric[],
  decayingTrends: TrendingMetric[],
  topInfluencers: InfluencerTrendingActivity[],
  predictions: TrendingPrediction[],
  timeframe: TrendingTimeframe
): TrendingReport {
  const totalPosts = topTrends.reduce((sum, t) => sum + t.postsLastDay, 0)
  const avgEngagement = topTrends.reduce((sum, t) => sum + t.engagementScore, 0) / topTrends.length

  const sentimentCounts = topTrends.reduce(
    (acc, t) => {
      acc[t.sentiment] = (acc[t.sentiment] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const overallSentiment =
    (sentimentCounts['POSITIVE'] || 0) > (sentimentCounts['NEGATIVE'] || 0) ? 'POSITIVE' : 'NEUTRAL'

  return {
    id: `report-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    timeframe,
    topTrends: topTrends.slice(0, 10),
    risingTrends: risingTrends.slice(0, 5),
    decayingTrends: decayingTrends.slice(0, 5),
    topInfluencers: topInfluencers.slice(0, 10),
    predictions: predictions.slice(0, 5),
    sentiment: {
      overall: overallSentiment,
      breakdown: sentimentCounts,
    },
    metrics: {
      totalPosts,
      totalEngagement: avgEngagement * topTrends.length,
      averageEngagementRate: avgEngagement,
      uniqueCreators: topTrends.length,
    },
  }
}

/**
 * Calculate relative performance
 */
export function calculateRelativePerformance(
  current: TrendingMetric,
  competitors: TrendingMetric[]
): number {
  if (competitors.length === 0) return 100

  const avgRank = competitors.reduce((sum, c) => sum + c.currentRank, 0) / competitors.length
  const avgEngagement = competitors.reduce((sum, c) => sum + c.engagementScore, 0) / competitors.length

  const rankPerformance = (avgRank / Math.max(current.currentRank, 1)) * 50
  const engagementPerformance = ((current.engagementScore / Math.max(avgEngagement, 1)) * 50)

  return Math.round(Math.min(100, rankPerformance + engagementPerformance))
}

/**
 * Get trending alert severity
 */
export function getTrendingAlertSeverity(
  type: string,
  virality: number,
  momentum: number
): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  if (type === 'VIRAL' && virality > 90) return 'CRITICAL'
  if (virality > 80) return 'HIGH'
  if (momentum > 70) return 'MEDIUM'
  return 'LOW'
}

/**
 * Format trend metrics for display
 */
export function formatTrendMetrics(metric: TrendingMetric): {
  trendIcon: string
  trendLabel: string
  strengthColor: string
} {
  const icons: Record<TrendDirection, string> = {
    UP: '📈',
    DOWN: '📉',
    STABLE: '➡️',
  }

  const colors: Record<'WEAK' | 'MODERATE' | 'STRONG' | 'VIRAL', string> = {
    WEAK: 'text-gray-600',
    MODERATE: 'text-blue-600',
    STRONG: 'text-orange-600',
    VIRAL: 'text-red-600',
  }

  return {
    trendIcon: icons[metric.direction],
    trendLabel: `${metric.direction === 'UP' ? '+' : metric.direction === 'DOWN' ? '-' : ''}${Math.abs(metric.rankChange)} rank change`,
    strengthColor: colors[metric.trendStrength],
  }
}

/**
 * Calculate hashtag growth
 */
export function calculateHashtagGrowth(postsLastDay: number, postsLastWeek: number): number {
  if (postsLastWeek === 0) return 0
  const avgDaily = postsLastWeek / 7
  return Math.round(((postsLastDay - avgDaily) / Math.max(avgDaily, 1)) * 100)
}
