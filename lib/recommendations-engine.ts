/**
 * AI-Powered Recommendations Engine
 * - Connection recommendations (People You May Know)
 * - Post/content recommendations (feed ranking)
 * - Job recommendations
 * - Skill recommendations
 */

import { prisma } from './db'

/**
 * Calculate similarity score between two users (0-100)
 */
function calculateUserSimilarity(
  user1: {
    location?: string | null
    skills?: { name: string }[]
    connections?: number
  },
  user2: {
    location?: string | null
    skills?: { name: string }[]
    connections?: number
  }
): number {
  let score = 0

  // Location match (30 points)
  if (user1.location && user2.location && user1.location === user2.location) {
    score += 30
  }

  // Shared skills (up to 40 points)
  if (user1.skills && user2.skills) {
    const skills1 = new Set(user1.skills.map(s => s.name))
    const skills2 = new Set(user2.skills.map(s => s.name))
    const sharedSkills = [...skills1].filter(s => skills2.has(s))
    score += Math.min(sharedSkills.length * 8, 40)
  }

  // Similar network size (up to 30 points)
  if (user1.connections && user2.connections) {
    const ratio = Math.min(user1.connections, user2.connections) / Math.max(user1.connections, user2.connections)
    score += ratio * 30
  }

  return Math.min(score, 100)
}

/**
 * Get connection recommendations for a user
 */
export async function getConnectionRecommendations(
  userId: string,
  limit: number = 20
): Promise<Array<{ user: any; score: number; reason: string }>> {
  // Get current user with profile data
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        select: {
          location: true,
          headline: true,
          skills: {
            select: { name: true }
          }
        }
      },
      connections: {
        where: { status: 'ACCEPTED' },
        select: {
          fromUserId: true,
          toUserId: true
        }
      },
      connectionsTo: {
        where: { status: 'ACCEPTED' },
        select: {
          fromUserId: true,
          toUserId: true
        }
      }
    }
  })

  if (!currentUser) return []

  // Get IDs of users already connected or pending
  const connectedIds = new Set<string>()
  currentUser.connections.forEach(c => connectedIds.add(c.toUserId))
  currentUser.connectionsTo.forEach(c => connectedIds.add(c.fromUserId))
  connectedIds.add(userId) // Exclude self

  // Get mutual connections
  const mutualConnections = await prisma.user.findMany({
    where: {
      id: { notIn: Array.from(connectedIds) },
      status: 'ACTIVE',
      OR: [
        { connections: { some: { toUserId: { in: Array.from(connectedIds) }, status: 'ACCEPTED' } } },
        { connectionsTo: { some: { fromUserId: { in: Array.from(connectedIds) }, status: 'ACCEPTED' } } }
      ]
    },
    include: {
      profile: {
        select: {
          location: true,
          headline: true,
          bio: true,
          skills: {
            select: { name: true }
          }
        }
      },
      connections: {
        where: { status: 'ACCEPTED' },
        select: { toUserId: true }
      },
      connectionsTo: {
        where: { status: 'ACCEPTED' },
        select: { fromUserId: true }
      }
    },
    take: limit * 2
  })

  // Calculate similarity scores
  const recommendations = mutualConnections.map(user => {
    const userConnectionCount = user.connections.length + user.connectionsTo.length
    const currentUserConnectionCount = currentUser.connections.length + currentUser.connectionsTo.length

    const score = calculateUserSimilarity(
      {
        location: currentUser.profile?.location,
        skills: currentUser.profile?.skills || [],
        connections: currentUserConnectionCount
      },
      {
        location: user.profile?.location,
        skills: user.profile?.skills || [],
        connections: userConnectionCount
      }
    )

    // Generate reason
    let reason = ''
    const userConnIds = new Set([
      ...user.connections.map(c => c.toUserId),
      ...user.connectionsTo.map(c => c.fromUserId)
    ])
    const myConnIds = new Set([
      ...currentUser.connections.map(c => c.toUserId),
      ...currentUser.connectionsTo.map(c => c.fromUserId)
    ])
    const mutualCount = [...userConnIds].filter(id => myConnIds.has(id)).length

    const userLocation = user.profile?.location
    const currentLocation = currentUser.profile?.location

    if (mutualCount > 0) {
      reason = `${mutualCount} mutual connection${mutualCount > 1 ? 's' : ''}`
    } else if (userLocation && currentLocation && userLocation === currentLocation) {
      reason = `Lives in ${userLocation}`
    } else if (user.profile?.headline) {
      reason = user.profile.headline
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        bio: user.profile?.bio,
        headline: user.profile?.headline,
        location: user.profile?.location
      },
      score,
      reason
    }
  })

  // Sort by score and return top results
  return recommendations
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/**
 * Calculate post relevance score for a user
 */
function calculatePostRelevance(
  post: any,
  userId: string,
  userEngagement: Map<string, number>,
  userInterests: Set<string>
): number {
  let score = 0

  // Recency (up to 25 points) - decay over 7 days
  const ageInHours = (Date.now() - post.createdAt.getTime()) / (1000 * 60 * 60)
  score += Math.max(0, 25 - (ageInHours / 168) * 25) // 168 hours = 7 days

  // Engagement with author (up to 25 points)
  const authorEngagement = userEngagement.get(post.authorId) || 0
  score += Math.min(authorEngagement * 5, 25)

  // Post popularity (up to 25 points)
  const totalEngagement = (post._count?.reactions || 0) + (post._count?.comments || 0) * 2
  score += Math.min(totalEngagement / 2, 25)

  // Content relevance (up to 25 points)
  const content = post.content.toLowerCase()
  let interestMatches = 0
  for (const interest of userInterests) {
    if (content.includes(interest.toLowerCase())) {
      interestMatches++
    }
  }
  score += Math.min(interestMatches * 5, 25)

  return Math.min(score, 100)
}

/**
 * Get personalized feed recommendations
 */
export async function getFeedRecommendations(
  userId: string,
  limit: number = 50
): Promise<any[]> {
  // Get user's connections
  const userConnections = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId, status: 'ACCEPTED' },
        { toUserId: userId, status: 'ACCEPTED' }
      ]
    },
    select: { fromUserId: true, toUserId: true }
  })

  const connectionIds = userConnections.map(c =>
    c.fromUserId === userId ? c.toUserId : c.fromUserId
  )

  // Get user's engagement history (last 30 days)
  const userReactions = await prisma.reaction.findMany({
    where: {
      userId,
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    },
    include: { post: { select: { authorId: true } } }
  })

  const userComments = await prisma.comment.findMany({
    where: {
      authorId: userId,
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    },
    select: { postId: true }
  })

  // Build engagement map
  const engagementMap = new Map<string, number>()
  userReactions.forEach(r => {
    const authorId = r.post.authorId
    engagementMap.set(authorId, (engagementMap.get(authorId) || 0) + 1)
  })

  // Get user's skills/interests
  const userProfile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      skills: { select: { name: true } }
    }
  })
  const interests = new Set(userProfile?.skills.map(s => s.name) || [])

  // Get recent posts from network and public posts
  const posts = await prisma.post.findMany({
    where: {
      OR: [
        { authorId: { in: connectionIds }, visibility: { in: ['PUBLIC', 'CONNECTIONS'] } },
        { visibility: 'PUBLIC' }
      ],
      createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
          profile: {
            select: {
              experiences: {
                where: { isCurrent: true },
                select: {
                  title: true,
                  company: true,
                  isCurrent: true
                },
                take: 1
              }
            }
          }
        }
      },
      reactions: {
        select: {
          id: true,
          type: true,
          userId: true
        }
      },
      hashtags: {
        select: {
          name: true
        }
      },
      media: {
        select: {
          url: true,
          contentType: true
        }
      },
      poll: {
        include: {
          options: {
            include: {
              votes: {
                select: {
                  userId: true
                }
              }
            }
          }
        }
      },
      _count: {
        select: {
          reactions: true,
          comments: true,
          shares: true
        }
      }
    },
    take: limit * 3 // Get more to filter
  })

  // Calculate relevance scores
  const rankedPosts = posts.map(post => ({
    ...post,
    relevanceScore: calculatePostRelevance(post, userId, engagementMap, interests)
  }))

  // Sort by relevance and return top posts
  return rankedPosts
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, limit)
}

/**
 * Get job recommendations for a user
 */
export async function getJobRecommendations(
  userId: string,
  limit: number = 20
): Promise<Array<{ job: any; score: number; matchReasons: string[] }>> {
  // Get user profile and skills
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        select: {
          location: true,
          skills: {
            select: { name: true }
          }
        }
      }
    }
  })

  if (!user) return []

  const userSkills = new Set(user.profile?.skills.map(s => s.name) || [])
  const userLocation = user.profile?.location

  // Get active jobs
  const jobs = await prisma.job.findMany({
    where: {
      status: 'OPEN',
      closedAt: null
    },
    take: limit * 2
  })

  // Calculate job match scores
  const recommendations = jobs.map(job => {
    let score = 0
    const matchReasons: string[] = []

    // Skill match (up to 50 points)
    const jobSkills = new Set(job.requiredSkills)
    const matchingSkills = [...userSkills].filter(s => jobSkills.has(s))
    if (matchingSkills.length > 0) {
      score += Math.min(matchingSkills.length * 10, 50)
      matchReasons.push(`${matchingSkills.length} matching skill${matchingSkills.length > 1 ? 's' : ''}`)
    }

    // Location match (30 points)
    if (job.location && userLocation && job.location === userLocation) {
      score += 30
      matchReasons.push('Location match')
    } else if (job.jobType === 'REMOTE') {
      score += 20
      matchReasons.push('Remote opportunity')
    }

    // Job recency (up to 20 points)
    const ageInDays = (Date.now() - job.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    score += Math.max(0, 20 - ageInDays * 2)
    if (ageInDays < 7) {
      matchReasons.push('Recently posted')
    }

    return {
      job: {
        id: job.id,
        title: job.title,
        description: job.description,
        location: job.location,
        jobType: job.jobType,
        employmentType: job.employmentType,
        company: job.company,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        salaryCurrency: job.salaryCurrency,
        createdAt: job.createdAt
      },
      score,
      matchReasons
    }
  })

  // Sort by score and return top matches
  return recommendations
    .filter(r => r.score > 20) // Minimum score threshold
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/**
 * Get skill recommendations based on user's current skills and network
 */
export async function getSkillRecommendations(
  userId: string,
  limit: number = 10
): Promise<Array<{ skill: string; reason: string }>> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        include: {
          skills: { select: { name: true } }
        }
      },
      connections: {
        where: { status: 'ACCEPTED' },
        select: { toUserId: true }
      },
      connectionsTo: {
        where: { status: 'ACCEPTED' },
        select: { fromUserId: true }
      }
    }
  })

  if (!user || !user.profile) return []

  const userSkills = new Set(user.profile.skills.map(s => s.name))
  const connectionIds = [
    ...user.connections.map(c => c.toUserId),
    ...user.connectionsTo.map(c => c.fromUserId)
  ]

  // Find skills in network
  const networkProfiles = await prisma.profile.findMany({
    where: {
      userId: { in: connectionIds }
    },
    include: {
      skills: { select: { name: true } }
    },
    take: 100
  })

  // Count skill frequency among connections
  const skillFrequency = new Map<string, number>()
  networkProfiles.forEach(profile => {
    profile.skills.forEach(s => {
      if (!userSkills.has(s.name)) {
        skillFrequency.set(s.name, (skillFrequency.get(s.name) || 0) + 1)
      }
    })
  })

  // Sort by frequency and return top skills
  return Array.from(skillFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([skill, count]) => ({
      skill,
      reason: `${count} connection${count > 1 ? 's' : ''} have this skill`
    }))
}

/**
 * Get trending topics based on recent post activity
 */
export async function getTrendingTopics(limit: number = 10): Promise<Array<{
  topic: string
  postCount: number
  engagementRate: number
}>> {
  // Get recent posts (last 24 hours)
  const recentPosts = await prisma.post.findMany({
    where: {
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      visibility: 'PUBLIC'
    },
    select: {
      content: true,
      _count: {
        select: {
          reactions: true,
          comments: true
        }
      }
    }
  })

  // Extract hashtags and keywords
  const topicCounts = new Map<string, { count: number; engagement: number }>()

  recentPosts.forEach(post => {
    // Extract hashtags
    const hashtags = post.content.match(/#\w+/g) || []
    const engagement = (post._count.reactions || 0) + (post._count.comments || 0) * 2

    hashtags.forEach(tag => {
      const topic = tag.toLowerCase()
      const current = topicCounts.get(topic) || { count: 0, engagement: 0 }
      topicCounts.set(topic, {
        count: current.count + 1,
        engagement: current.engagement + engagement
      })
    })
  })

  // Sort by a combination of frequency and engagement
  return Array.from(topicCounts.entries())
    .map(([topic, data]) => ({
      topic: topic.replace('#', ''),
      postCount: data.count,
      engagementRate: data.count > 0 ? data.engagement / data.count : 0
    }))
    .sort((a, b) => (b.postCount * b.engagementRate) - (a.postCount * a.engagementRate))
    .slice(0, limit)
}
