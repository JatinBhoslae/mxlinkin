/**
 * Feed System Utilities
 * Handles posts, comments, likes, and feed generation
 * Enhanced with content discovery and smart ranking
 */

// Content Discovery Types
export type ContentType = 'POST' | 'VIDEO' | 'ARTICLE' | 'DOCUMENT' | 'POLL' | 'EVENT'
export type SortOption = 'LATEST' | 'RELEVANT' | 'TOP' | 'TRENDING'
export type RelevanceScore = number // 0-100

export interface TrendingItem {
  id: string
  type: 'HASHTAG' | 'TOPIC' | 'CREATOR' | 'COMPANY'
  name: string
  displayName: string
  postsLastDay: number
  growthRate: number
  engagement: number
  rank: number
  trendingSince: string
}

export interface DiscoveryCard {
  id: string
  type: 'CREATOR' | 'HASHTAG' | 'TOPIC' | 'NEWSLETTER' | 'SCHOOL'
  title: string
  description?: string
  imageUrl?: string
  followerCount?: number
  recentPostsCount?: number
  relevanceScore: number
  actionUrl: string
}

export interface FeedSidebar {
  trending: TrendingItem[]
  suggestions: DiscoveryCard[]
  ads?: SponsoredContent[]
  events?: EventCard[]
}

export interface SponsoredContent {
  id: string
  advertiser: string
  content: string
  imageUrl?: string
  cta: string
  ctaUrl: string
  budget: number
  impressions: number
  clicks: number
  conversions?: number
}

export interface EventCard {
  id: string
  title: string
  date: string
  location?: string
  attendees: number
  imageUrl?: string
  actionUrl: string
}

export interface UserInterests {
  topics: string[]
  hashtags: string[]
  companies: string[]
  creators: string[]
  keywords: string[]
}

export interface SearchSuggestion {
  id: string
  type: 'PERSON' | 'HASHTAG' | 'TOPIC' | 'COMPANY'
  query: string
  displayText: string
  icon?: string
  searchCount: number
  trendingScore: number
}

export interface Post {
  id: string
  authorId: string
  author: {
    id: string
    name: string
    headline: string
    image?: string
  }
  content: string
  image?: string
  createdAt: string
  updatedAt: string
  likeCount: number
  commentCount: number
  shareCount: number
  liked?: boolean
}

export interface Comment {
  id: string
  postId: string
  authorId: string
  author: {
    id: string
    name: string
    image?: string
    headline: string
  }
  content: string
  createdAt: string
  likeCount: number
  liked?: boolean
  replies?: Comment[]
}

export interface FeedActivity {
  id: string
  type: 'post' | 'like' | 'comment' | 'share' | 'connection' | 'milestone'
  userId: string
  user: {
    id: string
    name: string
    headline: string
    image?: string
  }
  targetUser?: {
    id: string
    name: string
  }
  content?: string
  relatedPost?: Post
  timestamp: string
  metadata?: Record<string, any>
}

export interface FeedFilters {
  type?: 'all' | 'posts' | 'jobs' | 'articles' | 'videos'
  sortBy?: 'recent' | 'trending' | 'relevant'
  timeRange?: 'today' | 'week' | 'month' | 'all'
  author?: 'connections' | 'all'
}

export interface FeedStats {
  totalPosts: number
  totalLikes: number
  totalComments: number
  totalShares: number
  averageEngagement: number
  topPost?: Post
  engagementTrend: Array<{ date: string; count: number }>
}

// Post Management

/**
 * Validate post content
 */
export function validatePostContent(content: string): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!content || content.trim().length === 0) {
    errors.push('Post content cannot be empty')
  }

  if (content.length > 5000) {
    errors.push('Post must be 5000 characters or less')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Format post content for display
 */
export function formatPostContent(content: string): string {
  // Add line breaks, handle mentions, etc.
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('<br/>')
}

/**
 * Extract mentions from post
 */
export function extractMentions(content: string): string[] {
  const mentionRegex = /@\w+/g
  const matches = content.match(mentionRegex) || []
  return matches.map(m => m.substring(1)) // Remove @ symbol
}

/**
 * Extract hashtags from post
 */
export function extractHashtags(content: string): string[] {
  const hashtagRegex = /#\w+/g
  const matches = content.match(hashtagRegex) || []
  return matches.map(h => h.substring(1)) // Remove # symbol
}

// Feed Generation & Filtering

/**
 * Generate personalized feed for user
 */
export function generatePersonalizedFeed(
  posts: Post[],
  userConnections: string[],
  userLikes: string[],
  filters: FeedFilters = {}
): Post[] {
  let filtered = [...posts]

  // Filter by type
  if (filters.type && filters.type !== 'all') {
    // Would filter by type
  }

  // Filter by author
  if (filters.author === 'connections') {
    filtered = filtered.filter(p => userConnections.includes(p.authorId))
  }

  // Filter by time range
  if (filters.timeRange && filters.timeRange !== 'all') {
    const now = new Date()
    const days =
      filters.timeRange === 'today' ? 1 : filters.timeRange === 'week' ? 7 : 30
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
    filtered = filtered.filter(p => new Date(p.createdAt) > cutoff)
  }

  // Sort
  switch (filters.sortBy) {
    case 'trending':
      filtered.sort((a, b) => {
        const scoreA = a.likeCount + a.commentCount * 2
        const scoreB = b.likeCount + b.commentCount * 2
        return scoreB - scoreA
      })
      break
    case 'relevant':
      // Would use ML scoring
      filtered.sort((a, b) => b.likeCount - a.likeCount)
      break
    case 'recent':
    default:
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  return filtered
}

/**
 * Calculate engagement score for a post
 */
export function calculateEngagementScore(post: Post): number {
  const likes = post.likeCount * 1
  const comments = post.commentCount * 3
  const shares = post.shareCount * 5
  return likes + comments + shares
}

/**
 * Check if post is trending
 */
export function isTrendingPost(post: Post, threshold: number = 50): boolean {
  const score = calculateEngagementScore(post)
  const ageHours = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60)
  const engagementPerHour = score / Math.max(ageHours, 1)
  return engagementPerHour > threshold
}

// Engagement

/**
 * Calculate total engagement
 */
export function calculateTotalEngagement(posts: Post[]): number {
  return posts.reduce((sum, post) => sum + calculateEngagementScore(post), 0)
}

/**
 * Calculate average engagement per post
 */
export function calculateAverageEngagement(posts: Post[]): number {
  if (posts.length === 0) return 0
  return calculateTotalEngagement(posts) / posts.length
}

/**
 * Get engagement breakdown
 */
export function getEngagementBreakdown(post: Post): {
  likes: number
  comments: number
  shares: number
  total: number
} {
  return {
    likes: post.likeCount,
    comments: post.commentCount,
    shares: post.shareCount,
    total: post.likeCount + post.commentCount + post.shareCount,
  }
}

// Analytics

/**
 * Generate feed statistics
 */
export function generateFeedStats(posts: Post[]): FeedStats {
  const total = posts.length
  const likes = posts.reduce((sum, p) => sum + p.likeCount, 0)
  const comments = posts.reduce((sum, p) => sum + p.commentCount, 0)
  const shares = posts.reduce((sum, p) => sum + p.shareCount, 0)

  let topPost = posts[0]
  for (const post of posts) {
    if (calculateEngagementScore(post) > calculateEngagementScore(topPost)) {
      topPost = post
    }
  }

  return {
    totalPosts: total,
    totalLikes: likes,
    totalComments: comments,
    totalShares: shares,
    averageEngagement: calculateAverageEngagement(posts),
    topPost,
    engagementTrend: [], // Would calculate from historical data
  }
}

/**
 * Calculate engagement rate
 */
export function calculateEngagementRate(post: Post, viewCount: number = 100): number {
  if (viewCount === 0) return 0
  const engagementCount = post.likeCount + post.commentCount + post.shareCount
  return (engagementCount / viewCount) * 100
}

// Formatting

/**
 * Format post for display
 */
export function formatPostForDisplay(post: Post): Post {
  return {
    ...post,
    createdAt: new Date(post.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
  }
}

/**
 * Format comment for display
 */
export function formatCommentForDisplay(comment: Comment): Comment {
  return {
    ...comment,
    createdAt: new Date(comment.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
  }
}

/**
 * Get time since post
 */
export function getTimeSincePost(createdAt: string): string {
  const now = new Date()
  const then = new Date(createdAt)
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  
  return then.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

// Comment Management

/**
 * Validate comment content
 */
export function validateComment(content: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!content || content.trim().length === 0) {
    errors.push('Comment cannot be empty')
  }

  if (content.length > 1000) {
    errors.push('Comment must be 1000 characters or less')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Count replies in comment thread
 */
export function countCommentReplies(comment: Comment): number {
  let count = 0
  if (comment.replies) {
    count += comment.replies.length
    comment.replies.forEach(reply => {
      count += countCommentReplies(reply)
    })
  }
  return count
}

// Activity Tracking

/**
 * Create activity from post interaction
 */
export function createActivityFromPostInteraction(
  type: 'like' | 'comment' | 'share',
  userId: string,
  post: Post
): FeedActivity {
  return {
    id: `${Date.now()}-${Math.random()}`,
    type,
    userId,
    user: {
      id: userId,
      name: '', // Would fetch
      headline: '',
    },
    relatedPost: post,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Filter activity feed by type
 */
export function filterActivityByType(
  activities: FeedActivity[],
  type?: FeedActivity['type']
): FeedActivity[] {
  if (!type) return activities
  return activities.filter(a => a.type === type)
}

/**
 * Get recent activity
 */
export function getRecentActivity(
  activities: FeedActivity[],
  hoursBack: number = 24
): FeedActivity[] {
  const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000)
  return activities.filter(a => new Date(a.timestamp) > cutoff)
}
// ============================================
// CONTENT DISCOVERY & SMART RANKING
// ============================================

/**
 * Calculate relevance score for a post (0-100)
 */
export function calculatePostRelevanceScore(
  post: Post,
  userConnections: string[],
  userInterests: UserInterests,
  userLikes: string[]
): RelevanceScore {
  let score = 50 // Base score

  // Author relevance - boost for connections
  if (userConnections.includes(post.authorId)) score += 15

  // Interest matching
  const hashtags = extractHashtags(post.content)
  const matchingHashtags = hashtags.filter((tag) => userInterests.hashtags.includes(tag)).length
  score += matchingHashtags * 3

  const matchingTopics = hashtags.filter((tag) => userInterests.topics.includes(tag)).length
  score += matchingTopics * 2

  // Recent engagement boost
  const hoursOld = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60)
  if (hoursOld < 1) score += 10
  else if (hoursOld < 24) score += 5

  // High engagement posts rank higher
  const engagementScore = (post.likeCount + post.commentCount * 2 + post.shareCount * 3) / 100
  score += Math.min(engagementScore, 20)

  // Media posts rank higher
  if (post.image) score += 5

  return Math.min(100, Math.max(0, Math.round(score)))
}

/**
 * Rank posts for personalized feed
 */
export function rankPostsForFeed(
  posts: Post[],
  userConnections: string[],
  userInterests: UserInterests,
  userLikes: string[],
  sortBy: SortOption = 'RELEVANT'
): Post[] {
  if (sortBy === 'LATEST') {
    return [...posts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }

  if (sortBy === 'TOP') {
    return [...posts].sort((a, b) => {
      const scoreA = calculateEngagementScore(a)
      const scoreB = calculateEngagementScore(b)
      return scoreB - scoreA
    })
  }

  if (sortBy === 'TRENDING') {
    return [...posts].sort((a, b) => {
      const scoreA = calculateEngagementScore(a)
      const scoreB = calculateEngagementScore(b)
      const ageA = (Date.now() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60)
      const ageB = (Date.now() - new Date(b.createdAt).getTime()) / (1000 * 60 * 60)
      const rateA = scoreA / Math.max(ageA, 1)
      const rateB = scoreB / Math.max(ageB, 1)
      return rateB - rateA
    })
  }

  // Default: RELEVANT
  return [...posts].sort((a, b) => {
    const scoreA = calculatePostRelevanceScore(a, userConnections, userInterests, userLikes)
    const scoreB = calculatePostRelevanceScore(b, userConnections, userInterests, userLikes)
    return scoreB - scoreA
  })
}

/**
 * Get trending hashtags and topics
 */
export function getTrendingTopics(
  posts: Post[],
  limit: number = 5
): TrendingItem[] {
  const hashtags = new Map<string, { count: number; engagement: number }>()

  posts.forEach((post) => {
    const tags = extractHashtags(post.content)
    tags.forEach((tag) => {
      const current = hashtags.get(tag) || { count: 0, engagement: 0 }
      current.count += 1
      current.engagement += calculateEngagementScore(post)
      hashtags.set(tag, current)
    })
  })

  return Array.from(hashtags.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, limit)
    .map((entry, index) => ({
      id: entry[0],
      type: 'HASHTAG',
      name: entry[0],
      displayName: `#${entry[0]}`,
      postsLastDay: entry[1].count,
      growthRate: 0, // Would calculate from previous data
      engagement: entry[1].engagement,
      rank: index + 1,
      trendingSince: new Date().toISOString(),
    }))
}

/**
 * Extract user interests from their activity
 */
export function extractUserInterestsFromActivity(
  userPosts: Post[],
  userLikes: string[],
  userConnections: string[]
): UserInterests {
  const topics = new Set<string>()
  const hashtags = new Set<string>()
  const keywords = new Set<string>()
  const creators = new Set<string>(userConnections)

  // Analyze user's own posts
  userPosts.forEach((post) => {
    const tags = extractHashtags(post.content)
    tags.forEach((tag) => hashtags.add(tag.toLowerCase()))

    const words = post.content.toLowerCase().split(/\s+/)
    words.filter((w) => w.length > 4).forEach((word) => keywords.add(word))
  })

  return {
    topics: Array.from(topics),
    hashtags: Array.from(hashtags),
    companies: [],
    creators: Array.from(creators),
    keywords: Array.from(keywords),
  }
}

/**
 * Detect sentiment from text
 */
export function detectSentiment(text: string): 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' {
  const positiveWords = ['great', 'excellent', 'amazing', 'love', 'perfect', 'awesome', 'happy', 'wonderful']
  const negativeWords = ['hate', 'terrible', 'awful', 'bad', 'worst', 'horrible', 'sad', 'disappointed']

  const lowerText = text.toLowerCase()
  const positiveMatches = positiveWords.filter((word) => lowerText.includes(word)).length
  const negativeMatches = negativeWords.filter((word) => lowerText.includes(word)).length

  if (positiveMatches > negativeMatches) return 'POSITIVE'
  if (negativeMatches > positiveMatches) return 'NEGATIVE'
  return 'NEUTRAL'
}

/**
 * Format trending display
 */
export function formatTrendingDisplay(
  trendingItem: TrendingItem
): { icon: string; label: string; subtitle: string } {
  const icons: Record<string, string> = {
    HASHTAG: '#️⃣',
    TOPIC: '🔥',
    CREATOR: '👤',
    COMPANY: '🏢',
  }

  const subtitles: Record<string, (item: TrendingItem) => string> = {
    HASHTAG: (item) => `${item.postsLastDay.toLocaleString()} posts today`,
    TOPIC: (item) => `Trending: +${item.growthRate.toFixed(1)}%`,
    CREATOR: (item) => `${item.engagement.toLocaleString()} engagements`,
    COMPANY: (item) => `${item.postsLastDay.toLocaleString()} posts`,
  }

  return {
    icon: icons[trendingItem.type],
    label: trendingItem.displayName,
    subtitle: subtitles[trendingItem.type](trendingItem),
  }
}

/**
 * Build feed sidebar with trending and suggestions
 */
export function buildFeedSidebar(
  trending: TrendingItem[],
  discoveryCards: DiscoveryCard[],
  ads?: SponsoredContent[],
  events?: EventCard[]
): FeedSidebar {
  return {
    trending: trending.slice(0, 5),
    suggestions: discoveryCards.slice(0, 3),
    ads: ads?.slice(0, 2),
    events: events?.slice(0, 2),
  }
}

/**
 * Generate search suggestions
 */
export function generateSearchSuggestions(
  query: string,
  recentSearches: string[],
  trendingTopics: string[]
): SearchSuggestion[] {
  const suggestions: SearchSuggestion[] = []

  // Add recent searches
  recentSearches
    .filter((search) => search.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 2)
    .forEach((search) => {
      suggestions.push({
        id: search,
        type: 'TOPIC',
        query: search,
        displayText: search,
        searchCount: 1,
        trendingScore: 0,
      })
    })

  // Add trending topics
  trendingTopics
    .filter((topic) => topic.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 3)
    .forEach((topic) => {
      suggestions.push({
        id: `trend_${topic}`,
        type: 'TOPIC',
        query: topic,
        displayText: `Trending: ${topic}`,
        searchCount: 100,
        trendingScore: 0.8,
      })
    })

  return suggestions
}

/**
 * Batch get post recommendations
 */
export function getPostRecommendations(
  posts: Post[],
  userConnections: string[],
  userInterests: UserInterests,
  userLikes: string[],
  limit: number = 10
): Post[] {
  return rankPostsForFeed(posts, userConnections, userInterests, userLikes, 'RELEVANT').slice(0, limit)
}

/**
 * Filter posts by content type (check for media, documents, etc.)
 */
export function filterPostsByType(
  posts: Post[],
  contentType: 'ALL' | 'MEDIA' | 'TEXT' | 'ARTICLES'
): Post[] {
  switch (contentType) {
    case 'MEDIA':
      return posts.filter((p) => p.image !== undefined)
    case 'TEXT':
      return posts.filter((p) => p.image === undefined)
    case 'ARTICLES':
      // Would check for article content type
      return posts.filter((p) => p.content.length > 500)
    case 'ALL':
    default:
      return posts
  }
}

/**
 * Get most engaged posts
 */
export function getMostEngagedPosts(posts: Post[], limit: number = 10): Post[] {
  return [...posts]
    .sort((a, b) => calculateEngagementScore(b) - calculateEngagementScore(a))
    .slice(0, limit)
}

/**
 * Get posts by hashtag
 */
export function getPostsByHashtag(posts: Post[], hashtag: string): Post[] {
  const cleanTag = hashtag.toLowerCase().replace(/^#/, '')
  return posts.filter((p) => {
    const tags = extractHashtags(p.content)
    return tags.some((t) => t.toLowerCase() === cleanTag)
  })
}