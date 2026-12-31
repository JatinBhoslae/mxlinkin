/**
 * Analytics Engine
 * - Profile view analytics
 * - Post performance metrics
 * - Connection growth tracking
 * - Search appearance analytics
 * - Engagement metrics
 */

import { prisma } from './db'

export interface ProfileAnalytics {
  totalViews: number
  viewsThisWeek: number
  viewsThisMonth: number
  topViewers: Array<{ user: any; viewCount: number }>
  viewsByDay: Array<{ date: string; views: number }>
  demographics: {
    byIndustry: Array<{ industry: string; count: number }>
    byLocation: Array<{ location: string; count: number }>
  }
}

export interface PostAnalytics {
  post: any
  impressions: number
  engagement: {
    reactions: number
    comments: number
    shares: number
    total: number
  }
  engagementRate: number
  reach: number
  topReactions: Array<{ type: string; count: number }>
}

export interface ConnectionGrowth {
  total: number
  thisWeek: number
  thisMonth: number
  growthByWeek: Array<{ week: string; count: number }>
  topSources: Array<{ source: string; count: number }>
}

/**
 * Get profile view analytics for a user
 */
export async function getProfileAnalytics(
  userId: string,
  dateRange: { start: Date; end: Date } = {
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    end: new Date()
  }
): Promise<ProfileAnalytics> {
  // Get profile views
  const profileViews = await prisma.profileView.findMany({
    where: {
      profileId: userId,
      viewedAt: {
        gte: dateRange.start,
        lte: dateRange.end
      }
    },
    include: {
      viewer: {
        include: {
          profile: {
            select: {
              location: true
            }
          }
        }
      }
    },
    orderBy: { viewedAt: 'desc' }
  })

  // Calculate total views
  const totalViews = profileViews.length
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  const viewsThisWeek = profileViews.filter(v => v.viewedAt >= oneWeekAgo).length
  const viewsThisMonth = profileViews.filter(v => v.viewedAt >= oneMonthAgo).length

  // Top viewers
  const viewerCounts = new Map<string, number>()
  const viewerData = new Map<string, any>()

  profileViews.forEach(view => {
    const viewerId = view.viewerId
    if (viewerId) {
      viewerCounts.set(viewerId, (viewerCounts.get(viewerId) || 0) + 1)
      if (!viewerData.has(viewerId)) {
        viewerData.set(viewerId, view.viewer)
      }
    }
  })

  const topViewers = Array.from(viewerCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([viewerId, count]) => ({
      user: viewerData.get(viewerId),
      viewCount: count
    }))

  // Views by day (last 30 days)
  const viewsByDay = new Map<string, number>()
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    return date.toISOString().split('T')[0]
  })

  last30Days.forEach(date => viewsByDay.set(date, 0))

  profileViews.forEach(view => {
    const date = view.viewedAt.toISOString().split('T')[0]
    if (viewsByDay.has(date)) {
      viewsByDay.set(date, (viewsByDay.get(date) || 0) + 1)
    }
  })

  const viewsByDayArray = Array.from(viewsByDay.entries())
    .map(([date, views]) => ({ date, views }))
    .reverse()

  // Demographics
  const locationCounts = new Map<string, number>()

  profileViews.forEach(view => {
    const location = view.viewer?.profile?.location
    if (location) {
      locationCounts.set(location, (locationCounts.get(location) || 0) + 1)
    }
  })

  const byLocation = Array.from(locationCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([location, count]) => ({ location, count }))

  return {
    totalViews,
    viewsThisWeek,
    viewsThisMonth,
    topViewers,
    viewsByDay: viewsByDayArray,
    demographics: {
      byIndustry: [], // Would need industry tracking on profile views
      byLocation
    }
  }
}

/**
 * Get analytics for a specific post
 */
export async function getPostAnalytics(postId: string): Promise<PostAnalytics> {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      reactions: {
        include: {
          user: {
            select: {
              id: true,
              name: true
            }
          }
        }
      },
      comments: {
        include: {
          author: {
            select: {
              id: true,
              name: true
            }
          }
        }
      },
      shares: true,
      _count: {
        select: {
          reactions: true,
          comments: true,
          shares: true
        }
      }
    }
  })

  if (!post) {
    throw new Error('Post not found')
  }

  // Calculate engagement metrics
  const reactions = post._count.reactions
  const comments = post._count.comments
  const shares = post._count.shares
  const totalEngagement = reactions + comments + shares

  // Impressions (views)
  const impressions = post.viewCount

  // Engagement rate (total engagement / impressions)
  const engagementRate = impressions > 0 ? (totalEngagement / impressions) * 100 : 0

  // Top reaction types
  const reactionCounts = new Map<string, number>()
  post.reactions.forEach(r => {
    const type = r.type
    reactionCounts.set(type, (reactionCounts.get(type) || 0) + 1)
  })

  const topReactions = Array.from(reactionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count }))

  // Reach (unique users who interacted)
  const uniqueUsers = new Set<string>()
  post.reactions.forEach(r => uniqueUsers.add(r.userId))
  post.comments.forEach(c => uniqueUsers.add(c.authorId))
  post.shares.forEach(s => uniqueUsers.add(s.userId))

  return {
    post: {
      id: post.id,
      content: post.content,
      createdAt: post.createdAt,
      author: post.author
    },
    impressions,
    engagement: {
      reactions,
      comments,
      shares,
      total: totalEngagement
    },
    engagementRate,
    reach: uniqueUsers.size,
    topReactions
  }
}

/**
 * Get analytics for all user posts
 */
export async function getUserPostsAnalytics(
  userId: string,
  limit: number = 10
): Promise<PostAnalytics[]> {
  const posts = await prisma.post.findMany({
    where: { authorId: userId },
    orderBy: { createdAt: 'desc' },
    take: limit
  })

  const analyticsPromises = posts.map(post => getPostAnalytics(post.id))
  return Promise.all(analyticsPromises)
}

/**
 * Get connection growth analytics
 */
export async function getConnectionGrowth(
  userId: string
): Promise<ConnectionGrowth> {
  // Get all connections
  const connections = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId, status: 'ACCEPTED' },
        { toUserId: userId, status: 'ACCEPTED' }
      ]
    },
    select: {
      acceptedAt: true,
      createdAt: true
    }
  })

  const total = connections.length
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

  const thisWeek = connections.filter(c => 
    c.acceptedAt && c.acceptedAt >= oneWeekAgo
  ).length

  const thisMonth = connections.filter(c =>
    c.acceptedAt && c.acceptedAt >= oneMonthAgo
  ).length

  // Growth by week (last 12 weeks)
  const growthByWeek = new Map<string, number>()
  const last12Weeks = Array.from({ length: 12 }, (_, i) => {
    const weekStart = new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000)
    return `Week ${12 - i}`
  })

  last12Weeks.forEach(week => growthByWeek.set(week, 0))

  connections.forEach(conn => {
    if (conn.acceptedAt) {
      const weeksAgo = Math.floor((Date.now() - conn.acceptedAt.getTime()) / (7 * 24 * 60 * 60 * 1000))
      if (weeksAgo < 12) {
        const weekLabel = `Week ${12 - weeksAgo}`
        growthByWeek.set(weekLabel, (growthByWeek.get(weekLabel) || 0) + 1)
      }
    }
  })

  const growthByWeekArray = Array.from(growthByWeek.entries())
    .map(([week, count]) => ({ week, count }))

  return {
    total,
    thisWeek,
    thisMonth,
    growthByWeek: growthByWeekArray,
    topSources: [] // Would need to track connection source (search, suggestions, etc.)
  }
}

/**
 * Get comprehensive dashboard analytics
 */
export async function getDashboardAnalytics(userId: string) {
  const [profileAnalytics, postsAnalytics, connectionGrowth] = await Promise.all([
    getProfileAnalytics(userId),
    getUserPostsAnalytics(userId, 5),
    getConnectionGrowth(userId)
  ])

  // Calculate average engagement rate
  const avgEngagementRate = postsAnalytics.length > 0
    ? postsAnalytics.reduce((sum, p) => sum + p.engagementRate, 0) / postsAnalytics.length
    : 0

  // Total impressions across all posts
  const totalImpressions = postsAnalytics.reduce((sum, p) => sum + p.impressions, 0)

  // Total engagement across all posts
  const totalEngagement = postsAnalytics.reduce((sum, p) => sum + p.engagement.total, 0)

  return {
    profile: profileAnalytics,
    posts: {
      recent: postsAnalytics,
      avgEngagementRate: Math.round(avgEngagementRate * 100) / 100,
      totalImpressions,
      totalEngagement
    },
    connections: connectionGrowth,
    summary: {
      profileViews: profileAnalytics.totalViews,
      profileViewsGrowth: profileAnalytics.viewsThisWeek,
      connections: connectionGrowth.total,
      connectionsGrowth: connectionGrowth.thisWeek,
      postEngagement: totalEngagement,
      avgEngagementRate: Math.round(avgEngagementRate * 100) / 100
    }
  }
}
