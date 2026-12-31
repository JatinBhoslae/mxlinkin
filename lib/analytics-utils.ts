/**
 * Analytics System Utilities
 * Handles profile analytics, post engagement, job metrics, and business intelligence
 */

export interface ProfileAnalytics {
  userId: string
  period: 'day' | 'week' | 'month' | 'year'
  profileViews: number
  searchAppearances: number
  postViews: number
  postEngagement: number
  followerGrowth: number
  connectionGrowth: number
  topViewers: Array<{
    userId: string
    name: string
    headline: string
    image?: string
    viewCount: number
  }>
}

export interface PostAnalytics {
  postId: string
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
  clicks: number
  engagementRate: number
  reach: number
  impressions: number
  demographics: {
    industries: Record<string, number>
    seniorities: Record<string, number>
    locations: Record<string, number>
  }
  timeline: Array<{
    timestamp: string
    views: number
    engagements: number
  }>
}

export interface JobAnalytics {
  jobId: string
  views: number
  applies: number
  saves: number
  applicationRate: number
  averageTimeToApply: number // in hours
  topSources: Array<{
    source: string
    count: number
  }>
  candidateQuality: {
    matched: number
    qualified: number
    interviewed: number
    hired: number
  }
  demographics: {
    experienceLevels: Record<string, number>
    locations: Record<string, number>
    skills: Record<string, number>
  }
}

export interface EngagementMetrics {
  totalViews: number
  totalLikes: number
  totalComments: number
  totalShares: number
  engagementRate: number
  averageEngagementPerPost: number
  topPerformingContent: Array<{
    id: string
    type: 'post' | 'article' | 'video'
    title: string
    engagement: number
  }>
}

export interface AudienceInsights {
  followers: number
  connections: number
  demographics: {
    industries: Record<string, number>
    jobFunctions: Record<string, number>
    seniorities: Record<string, number>
    locations: Record<string, number>
    companySize: Record<string, number>
  }
  growth: {
    daily: number
    weekly: number
    monthly: number
  }
}

export interface ContentPerformance {
  contentId: string
  contentType: 'post' | 'article' | 'video' | 'poll'
  publishedAt: string
  metrics: {
    views: number
    likes: number
    comments: number
    shares: number
    saves: number
    clickThroughRate: number
  }
  viralityScore: number
  qualityScore: number
}

// Profile Analytics

/**
 * Calculate engagement rate
 */
export function calculateEngagementRate(
  engagements: number,
  impressions: number
): number {
  if (impressions === 0) return 0
  return Math.round((engagements / impressions) * 10000) / 100
}

/**
 * Calculate profile strength score
 */
export function calculateProfileStrength(profile: {
  hasPhoto: boolean
  hasHeadline: boolean
  hasAbout: boolean
  experienceCount: number
  educationCount: number
  skillsCount: number
  recommendationsCount: number
}): number {
  let score = 0

  if (profile.hasPhoto) score += 15
  if (profile.hasHeadline) score += 10
  if (profile.hasAbout) score += 15
  if (profile.experienceCount > 0) score += 20
  if (profile.educationCount > 0) score += 15
  if (profile.skillsCount >= 5) score += 15
  if (profile.recommendationsCount >= 3) score += 10

  return Math.min(score, 100)
}

/**
 * Get growth percentage
 */
export function calculateGrowthPercentage(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

/**
 * Format analytics number
 */
export function formatAnalyticsNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`
  }
  return num.toString()
}

// Post Analytics

/**
 * Calculate virality score
 */
export function calculateViralityScore(
  shares: number,
  views: number,
  averageShares: number
): number {
  if (views === 0) return 0

  const shareRate = shares / views
  const viralityMultiplier = shares / Math.max(averageShares, 1)

  return Math.min(shareRate * viralityMultiplier * 100, 100)
}

/**
 * Calculate content quality score
 */
export function calculateQualityScore(
  likes: number,
  comments: number,
  saves: number,
  views: number
): number {
  if (views === 0) return 0

  const weights = {
    like: 1,
    comment: 3,
    save: 5,
  }

  const weightedEngagement =
    likes * weights.like + comments * weights.comment + saves * weights.save

  return Math.min((weightedEngagement / views) * 100, 100)
}

/**
 * Get top performing posts
 */
export function getTopPerformingPosts(
  posts: ContentPerformance[],
  limit: number = 5
): ContentPerformance[] {
  return [...posts]
    .sort((a, b) => {
      const scoreA = a.metrics.likes + a.metrics.comments * 2 + a.metrics.shares * 3
      const scoreB = b.metrics.likes + b.metrics.comments * 2 + b.metrics.shares * 3
      return scoreB - scoreA
    })
    .slice(0, limit)
}

/**
 * Calculate best posting time
 */
export function analyzeBestPostingTime(
  posts: Array<{ publishedAt: string; engagement: number }>
): { hour: number; day: string } {
  const hourlyEngagement: Record<number, number> = {}
  const dailyEngagement: Record<string, number> = {}

  posts.forEach(post => {
    const date = new Date(post.publishedAt)
    const hour = date.getHours()
    const day = date.toLocaleDateString('en-US', { weekday: 'long' })

    hourlyEngagement[hour] = (hourlyEngagement[hour] || 0) + post.engagement
    dailyEngagement[day] = (dailyEngagement[day] || 0) + post.engagement
  })

  const bestHour = Object.entries(hourlyEngagement).reduce((a, b) =>
    b[1] > a[1] ? b : a
  )[0]

  const bestDay = Object.entries(dailyEngagement).reduce((a, b) =>
    b[1] > a[1] ? b : a
  )[0]

  return {
    hour: parseInt(bestHour),
    day: bestDay,
  }
}

// Job Analytics

/**
 * Calculate application conversion rate
 */
export function calculateApplicationRate(applies: number, views: number): number {
  if (views === 0) return 0
  return Math.round((applies / views) * 10000) / 100
}

/**
 * Calculate candidate quality score
 */
export function calculateCandidateQualityScore(quality: JobAnalytics['candidateQuality']): number {
  const total = quality.matched
  if (total === 0) return 0

  const weights = {
    qualified: 0.3,
    interviewed: 0.4,
    hired: 0.3,
  }

  const score =
    (quality.qualified / total) * weights.qualified +
    (quality.interviewed / total) * weights.interviewed +
    (quality.hired / total) * weights.hired

  return Math.round(score * 100)
}

/**
 * Get funnel conversion rates
 */
export function calculateFunnelConversions(quality: JobAnalytics['candidateQuality']) {
  return {
    viewToApply: quality.matched,
    applyToQualified: quality.matched > 0 ? (quality.qualified / quality.matched) * 100 : 0,
    qualifiedToInterview:
      quality.qualified > 0 ? (quality.interviewed / quality.qualified) * 100 : 0,
    interviewToHire:
      quality.interviewed > 0 ? (quality.hired / quality.interviewed) * 100 : 0,
  }
}

// Demographic Analysis

/**
 * Get top demographics
 */
export function getTopDemographics(
  demographics: Record<string, number>,
  limit: number = 5
): Array<{ label: string; count: number; percentage: number }> {
  const total = Object.values(demographics).reduce((sum, val) => sum + val, 0)

  return Object.entries(demographics)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
}

/**
 * Calculate audience diversity score
 */
export function calculateDiversityScore(demographics: Record<string, number>): number {
  const values = Object.values(demographics)
  const total = values.reduce((sum, val) => sum + val, 0)

  if (total === 0 || values.length <= 1) return 0

  // Shannon diversity index
  const proportions = values.map(v => v / total)
  const diversity = -proportions.reduce(
    (sum, p) => sum + (p > 0 ? p * Math.log(p) : 0),
    0
  )

  // Normalize to 0-100 scale
  const maxDiversity = Math.log(values.length)
  return Math.round((diversity / maxDiversity) * 100)
}

// Time Series Analysis

/**
 * Calculate trend direction
 */
export function calculateTrend(
  dataPoints: Array<{ timestamp: string; value: number }>
): 'up' | 'down' | 'stable' {
  if (dataPoints.length < 2) return 'stable'

  const recent = dataPoints.slice(-5)
  const older = dataPoints.slice(-10, -5)

  const recentAvg = recent.reduce((sum, d) => sum + d.value, 0) / recent.length
  const olderAvg = older.reduce((sum, d) => sum + d.value, 0) / Math.max(older.length, 1)

  const change = recentAvg - olderAvg
  const threshold = olderAvg * 0.05 // 5% threshold

  if (change > threshold) return 'up'
  if (change < -threshold) return 'down'
  return 'stable'
}

/**
 * Smooth time series data (moving average)
 */
export function smoothTimeSeries(
  dataPoints: Array<{ timestamp: string; value: number }>,
  windowSize: number = 3
): Array<{ timestamp: string; value: number }> {
  if (dataPoints.length < windowSize) return dataPoints

  return dataPoints.map((point, idx) => {
    const start = Math.max(0, idx - Math.floor(windowSize / 2))
    const end = Math.min(dataPoints.length, idx + Math.ceil(windowSize / 2))
    const window = dataPoints.slice(start, end)
    const avg = window.reduce((sum, d) => sum + d.value, 0) / window.length

    return {
      timestamp: point.timestamp,
      value: Math.round(avg),
    }
  })
}

// Benchmarking

/**
 * Compare performance against benchmarks
 */
export function compareAgainstBenchmark(
  userMetric: number,
  benchmark: number
): { status: 'above' | 'below' | 'average'; percentage: number } {
  const diff = ((userMetric - benchmark) / benchmark) * 100

  if (Math.abs(diff) < 10) {
    return { status: 'average', percentage: Math.round(diff) }
  }

  return {
    status: diff > 0 ? 'above' : 'below',
    percentage: Math.round(Math.abs(diff)),
  }
}

/**
 * Get performance percentile
 */
export function calculatePercentile(value: number, allValues: number[]): number {
  if (allValues.length === 0) return 0

  const sorted = [...allValues].sort((a, b) => a - b)
  const index = sorted.findIndex(v => v >= value)

  if (index === -1) return 100
  return Math.round((index / sorted.length) * 100)
}

// Reporting

/**
 * Generate executive summary
 */
export function generateExecutiveSummary(
  profileAnalytics: ProfileAnalytics,
  engagementMetrics: EngagementMetrics
) {
  const totalEngagement =
    engagementMetrics.totalLikes +
    engagementMetrics.totalComments +
    engagementMetrics.totalShares

  return {
    profileViews: profileAnalytics.profileViews,
    profileViewsGrowth: profileAnalytics.followerGrowth,
    totalEngagement,
    engagementRate: engagementMetrics.engagementRate,
    reach: engagementMetrics.totalViews,
    topContent: engagementMetrics.topPerformingContent[0],
  }
}

/**
 * Export analytics data to CSV format
 */
export function exportToCSV(
  data: Array<Record<string, any>>,
  columns: string[]
): string {
  const headers = columns.join(',')
  const rows = data.map(row =>
    columns.map(col => {
      const value = row[col]
      return typeof value === 'string' && value.includes(',')
        ? `"${value}"`
        : value
    }).join(',')
  )

  return [headers, ...rows].join('\n')
}
