import prisma from '@/lib/prisma'

interface SearchOptions {
  query: string
  limit?: number
  offset?: number
  type?: 'users' | 'posts' | 'jobs'
}

export async function searchUsers(options: SearchOptions) {
  const { query, limit = 10, offset = 0 } = options

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
        { profile: { headline: { contains: query, mode: 'insensitive' } } }
      ]
    },
    select: {
      id: true,
      name: true,
      image: true,
      profile: {
        select: {
          headline: true,
          location: true
        }
      }
    },
    take: limit,
    skip: offset
  })

  return users
}

export async function searchPosts(options: SearchOptions) {
  const { query, limit = 10, offset = 0 } = options

  const posts = await prisma.post.findMany({
    where: {
      content: {
        contains: query,
        mode: 'insensitive'
      }
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true
        }
      }
    },
    take: limit,
    skip: offset,
    orderBy: {
      createdAt: 'desc'
    }
  })

  return posts
}

export async function searchJobs(options: SearchOptions) {
  const { query, limit = 10, offset = 0 } = options

  const jobs = await prisma.job.findMany({
    where: {
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { company: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } }
      ]
    },
    take: limit,
    skip: offset,
    orderBy: {
      createdAt: 'desc'
    }
  })

  return jobs
}

export async function getRecommendedJobs(userId: string, limit = 10) {
  // Return trending jobs (JobPreference model doesn't exist)
  return prisma.job.findMany({
    take: limit,
    orderBy: {
      createdAt: 'desc'
    }
  })
}

export async function getRecommendedConnections(userId: string, limit = 10) {
  // Get users with similar skills and connections
  const userConnections = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId, status: 'ACCEPTED' },
        { toUserId: userId, status: 'ACCEPTED' }
      ]
    }
  })

  const connectedIds = userConnections.map((c) => 
    c.fromUserId === userId ? c.toUserId : c.fromUserId
  )

  const recommendations = await prisma.user.findMany({
    where: {
      AND: [
        { id: { not: userId } },
        { id: { notIn: connectedIds } }
      ]
    },
    take: limit
  })

  return recommendations
}

export async function getRecommendedContent(userId: string, limit = 10) {
  // Get posts from user's connections and related users
  const userConnections = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId, status: 'ACCEPTED' },
        { toUserId: userId, status: 'ACCEPTED' }
      ]
    }
  })

  const connectedIds = userConnections.map((c) =>
    c.fromUserId === userId ? c.toUserId : c.fromUserId
  )

  const posts = await prisma.post.findMany({
    where: {
      authorId: { in: connectedIds }
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      _count: {
        select: {
          reactions: true,
          comments: true
        }
      }
    },
    take: limit,
    orderBy: {
      createdAt: 'desc'
    }
  })

  return posts
}
