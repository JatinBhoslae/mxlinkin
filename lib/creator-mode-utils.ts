/**
 * Creator Mode & Newsletter Platform Utilities
 * MXLinkin Creator Mode with newsletters, content analytics, and monetization
 */

export type CreatorStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING_REVIEW' | 'SUSPENDED'
export type NewsletterFrequency = 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'
export type NewsletterStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED'
export type ContentType = 'ARTICLE' | 'POST' | 'VIDEO' | 'NEWSLETTER' | 'POLL' | 'DOCUMENT'
export type MonetizationStatus = 'ENABLED' | 'DISABLED' | 'PENDING' | 'REJECTED'

export interface CreatorProfile {
  userId: string
  isCreator: boolean
  status: CreatorStatus
  creatorSince: string
  displayName: string
  tagline?: string
  topics: string[]
  featuredContent: string[]
  customButton?: CreatorButton
  verifiedCreator: boolean
  creatorBadge?: string
  analytics: CreatorAnalytics
  monetization?: MonetizationSettings
  createdAt: string
  updatedAt: string
}

export interface CreatorButton {
  text: string
  url: string
  type: 'WEBSITE' | 'NEWSLETTER' | 'BOOKING' | 'CUSTOM'
}

export interface CreatorAnalytics {
  totalFollowers: number
  totalSubscribers: number
  totalViews: number
  totalEngagements: number
  averageEngagementRate: number
  contentPublished: number
  topPerformingContent: string[]
  followerGrowth: GrowthMetric[]
  audienceDemographics: AudienceDemographics
  reachMetrics: ReachMetrics
}

export interface GrowthMetric {
  date: string
  count: number
  growth: number
}

export interface AudienceDemographics {
  byLocation: Record<string, number>
  byIndustry: Record<string, number>
  bySeniority: Record<string, number>
  byCompanySize: Record<string, number>
}

export interface ReachMetrics {
  impressions: number
  uniqueViewers: number
  clickThroughRate: number
  shareRate: number
  saveRate: number
}

export interface Newsletter {
  id: string
  creatorId: string
  creatorName: string
  creatorAvatar?: string
  title: string
  description: string
  coverImage?: string
  frequency: NewsletterFrequency
  subscriberCount: number
  totalEditions: number
  status: NewsletterStatus
  topics: string[]
  isVerified: boolean
  isPaid: boolean
  price?: number
  currency?: string
  createdAt: string
  updatedAt: string
}

export interface NewsletterEdition {
  id: string
  newsletterId: string
  title: string
  content: string
  excerpt: string
  coverImage?: string
  publishedAt?: string
  scheduledFor?: string
  status: NewsletterStatus
  viewCount: number
  openRate: number
  clickRate: number
  shareCount: number
  commentCount: number
  createdAt: string
  updatedAt: string
}

export interface NewsletterSubscription {
  id: string
  newsletterId: string
  userId: string
  subscribedAt: string
  isActive: boolean
  emailNotifications: boolean
  paymentStatus?: 'ACTIVE' | 'CANCELLED' | 'EXPIRED'
}

export interface ContentAnalytics {
  contentId: string
  contentType: ContentType
  views: number
  uniqueViewers: number
  likes: number
  comments: number
  shares: number
  saves: number
  engagementRate: number
  averageTimeSpent: number
  clickThroughRate: number
  topReferrers: string[]
  viewerDemographics: AudienceDemographics
  performanceScore: number
}

export interface MonetizationSettings {
  status: MonetizationStatus
  methods: MonetizationMethod[]
  totalEarnings: number
  pendingEarnings: number
  payoutThreshold: number
  payoutMethod?: string
  taxInfo?: TaxInformation
}

export interface MonetizationMethod {
  type: 'NEWSLETTER' | 'SPONSORED_CONTENT' | 'CONSULTATION' | 'DIGITAL_PRODUCT'
  enabled: boolean
  pricing?: number
  currency?: string
}

export interface TaxInformation {
  country: string
  taxId?: string
  businessEntity?: string
  verified: boolean
}

export interface CreatorGoal {
  id: string
  creatorId: string
  type: 'FOLLOWERS' | 'SUBSCRIBERS' | 'ENGAGEMENT' | 'REVENUE'
  target: number
  current: number
  deadline?: string
  achieved: boolean
  achievedAt?: string
}

export interface CreatorInsight {
  id: string
  creatorId: string
  type: 'TIP' | 'TREND' | 'OPPORTUNITY' | 'WARNING'
  title: string
  description: string
  actionable: boolean
  action?: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH'
  createdAt: string
}

/**
 * Calculate engagement rate
 */
export function calculateEngagementRate(
  likes: number,
  comments: number,
  shares: number,
  views: number
): number {
  if (views === 0) return 0
  const totalEngagements = likes + comments + shares
  return Math.round((totalEngagements / views) * 100 * 100) / 100
}

/**
 * Format creator stats for display
 */
export function formatCreatorStat(value: number): string {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`
  }
  return value.toString()
}

/**
 * Calculate newsletter open rate
 */
export function calculateOpenRate(opens: number, sent: number): number {
  if (sent === 0) return 0
  return Math.round((opens / sent) * 100 * 100) / 100
}

/**
 * Get newsletter frequency display
 */
export function getFrequencyDisplay(frequency: NewsletterFrequency): string {
  const displays: Record<NewsletterFrequency, string> = {
    DAILY: 'Daily',
    WEEKLY: 'Weekly',
    BIWEEKLY: 'Every 2 weeks',
    MONTHLY: 'Monthly',
  }
  return displays[frequency]
}

/**
 * Validate newsletter title
 */
export function validateNewsletterTitle(title: string): {
  valid: boolean
  error?: string
} {
  if (!title.trim()) {
    return { valid: false, error: 'Title is required' }
  }
  if (title.length < 3) {
    return { valid: false, error: 'Title must be at least 3 characters' }
  }
  if (title.length > 100) {
    return { valid: false, error: 'Title must be less than 100 characters' }
  }
  return { valid: true }
}

/**
 * Calculate content performance score
 */
export function calculatePerformanceScore(analytics: Partial<ContentAnalytics>): number {
  const {
    views = 0,
    likes = 0,
    comments = 0,
    shares = 0,
    saves = 0,
    engagementRate = 0,
  } = analytics

  // Weighted scoring
  const viewScore = Math.min(views / 1000, 1) * 20
  const engagementScore = engagementRate * 0.5
  const socialScore = ((likes + comments * 2 + shares * 3 + saves * 2) / Math.max(views, 1)) * 30
  
  return Math.min(Math.round(viewScore + engagementScore + socialScore), 100)
}

/**
 * Sort newsletters by various criteria
 */
export function sortNewsletters(
  newsletters: Newsletter[],
  sortBy: 'subscribers' | 'recent' | 'alphabetical' = 'recent'
): Newsletter[] {
  return [...newsletters].sort((a, b) => {
    switch (sortBy) {
      case 'subscribers':
        return b.subscriberCount - a.subscriberCount
      case 'alphabetical':
        return a.title.localeCompare(b.title)
      case 'recent':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    }
  })
}

/**
 * Filter newsletters
 */
export function filterNewsletters(
  newsletters: Newsletter[],
  filters: {
    topics?: string[]
    isPaid?: boolean
    minSubscribers?: number
    search?: string
  }
): Newsletter[] {
  return newsletters.filter((newsletter) => {
    if (filters.topics && !filters.topics.some((topic) => newsletter.topics.includes(topic))) {
      return false
    }
    if (filters.isPaid !== undefined && newsletter.isPaid !== filters.isPaid) {
      return false
    }
    if (filters.minSubscribers && newsletter.subscriberCount < filters.minSubscribers) {
      return false
    }
    if (filters.search) {
      const search = filters.search.toLowerCase()
      const matchesTitle = newsletter.title.toLowerCase().includes(search)
      const matchesDescription = newsletter.description.toLowerCase().includes(search)
      const matchesTopics = newsletter.topics.some((topic) =>
        topic.toLowerCase().includes(search)
      )
      if (!matchesTitle && !matchesDescription && !matchesTopics) {
        return false
      }
    }
    return true
  })
}

/**
 * Calculate follower growth percentage
 */
export function calculateGrowthPercentage(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

/**
 * Get creator tier based on followers
 */
export function getCreatorTier(followers: number): {
  tier: string
  badge: string
  color: string
} {
  if (followers >= 100000) {
    return { tier: 'Elite Creator', badge: '💎', color: 'text-purple-600' }
  }
  if (followers >= 50000) {
    return { tier: 'Top Creator', badge: '⭐', color: 'text-yellow-600' }
  }
  if (followers >= 10000) {
    return { tier: 'Rising Creator', badge: '🚀', color: 'text-blue-600' }
  }
  if (followers >= 1000) {
    return { tier: 'Growing Creator', badge: '🌱', color: 'text-green-600' }
  }
  return { tier: 'New Creator', badge: '✨', color: 'text-gray-600' }
}

/**
 * Generate content calendar suggestions
 */
export function generateContentSuggestions(
  frequency: NewsletterFrequency,
  lastPublished?: string
): Date[] {
  const suggestions: Date[] = []
  const now = new Date()
  const base = lastPublished ? new Date(lastPublished) : now

  const intervals: Record<NewsletterFrequency, number> = {
    DAILY: 1,
    WEEKLY: 7,
    BIWEEKLY: 14,
    MONTHLY: 30,
  }

  const interval = intervals[frequency]
  
  for (let i = 1; i <= 4; i++) {
    const nextDate = new Date(base)
    nextDate.setDate(nextDate.getDate() + interval * i)
    if (nextDate > now) {
      suggestions.push(nextDate)
    }
  }

  return suggestions
}

/**
 * Validate monetization eligibility
 */
export function validateMonetizationEligibility(analytics: CreatorAnalytics): {
  eligible: boolean
  requirements: Array<{ met: boolean; requirement: string }>
} {
  const requirements = [
    {
      met: analytics.totalFollowers >= 1000,
      requirement: 'At least 1,000 followers',
    },
    {
      met: analytics.contentPublished >= 10,
      requirement: 'At least 10 published content pieces',
    },
    {
      met: analytics.averageEngagementRate >= 2,
      requirement: 'Average engagement rate of 2% or higher',
    },
  ]

  return {
    eligible: requirements.every((r) => r.met),
    requirements,
  }
}

/**
 * Format earnings
 */
export function formatEarnings(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

/**
 * Calculate estimated earnings
 */
export function calculateEstimatedEarnings(
  subscribers: number,
  price: number,
  conversionRate: number = 0.05
): number {
  return Math.round(subscribers * conversionRate * price * 100) / 100
}
