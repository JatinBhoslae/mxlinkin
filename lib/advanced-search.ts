/**
 * Advanced Search Functionality
 * Comprehensive search with advanced filters for people, jobs, and content
 */

import type { Prisma } from '@prisma/client'
import { prisma } from './db'

// Search filter interfaces
export interface PeopleSearchFilters {
  query?: string
  location?: string
  currentCompany?: string
  pastCompany?: string
  skills?: string[]
  connections?: 'first' | 'second' | 'third'
  limit?: number
  offset?: number
}

export interface JobSearchFilters {
  query?: string
  location?: string
  remote?: boolean
  employmentType?: string
  salaryMin?: number
  salaryMax?: number
  postedWithin?: number // days
  limit?: number
  offset?: number
}

export interface ContentSearchFilters {
  query?: string
  authorId?: string
  fromDate?: Date
  toDate?: Date
  hasMedia?: boolean
  sortBy?: 'relevance' | 'date' | 'engagement'
  limit?: number
  offset?: number
}

/**
 * Advanced people search
 */
export async function searchPeople(
  filters: PeopleSearchFilters,
  currentUserId?: string
): Promise<{ users: any[]; total: number }> {
  const where: Prisma.UserWhereInput = {}
  const profileWhere: Prisma.ProfileWhereInput = {}

  // Text search in name and profile
  if (filters.query) {
    where.OR = [
      { name: { contains: filters.query, mode: 'insensitive' } },
      { email: { contains: filters.query, mode: 'insensitive' } },
      {
        profile: {
          OR: [
            { headline: { contains: filters.query, mode: 'insensitive' } },
            { bio: { contains: filters.query, mode: 'insensitive' } },
            { about: { contains: filters.query, mode: 'insensitive' } }
          ]
        }
      }
    ]
  }

  // Location filter
  if (filters.location) {
    profileWhere.location = { contains: filters.location, mode: 'insensitive' }
  }

  // Current company filter
  if (filters.currentCompany) {
    profileWhere.experiences = {
      some: {
        company: { contains: filters.currentCompany, mode: 'insensitive' },
        isCurrent: true
      }
    }
  }

  // Past company filter (overrides current company if both specified)
  if (filters.pastCompany && !filters.currentCompany) {
    profileWhere.experiences = {
      some: {
        company: { contains: filters.pastCompany, mode: 'insensitive' }
      }
    }
  }

  // Skills filter
  if (filters.skills && filters.skills.length > 0) {
    profileWhere.skills = {
      some: {
        name: { in: filters.skills }
      }
    }
  }

  // Apply profile filters if any exist
  if (Object.keys(profileWhere).length > 0) {
    where.profile = profileWhere
  }

  // Connection degree filter
  if (currentUserId && filters.connections) {
    if (filters.connections === 'first') {
      // Direct connections
      const connections = await prisma.connection.findMany({
        where: {
          OR: [
            { fromUserId: currentUserId, status: 'ACCEPTED' },
            { toUserId: currentUserId, status: 'ACCEPTED' }
          ]
        },
        select: { fromUserId: true, toUserId: true }
      })

      const connectionIds = connections.map(c =>
        c.fromUserId === currentUserId ? c.toUserId : c.fromUserId
      )

      where.id = { in: connectionIds }
    }
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        profile: {
          include: {
            skills: { take: 5 },
            experiences: {
              where: { isCurrent: true },
              take: 1
            }
          }
        }
      },
      take: filters.limit || 20,
      skip: filters.offset || 0,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.count({ where })
  ])

  return { users, total }
}

/**
 * Advanced job search
 */
export async function searchJobs(
  filters: JobSearchFilters
): Promise<{ jobs: any[]; total: number }> {
  const where: Prisma.JobWhereInput = { status: 'OPEN' }

  // Text search
  if (filters.query) {
    where.OR = [
      { title: { contains: filters.query, mode: 'insensitive' } },
      { description: { contains: filters.query, mode: 'insensitive' } },
      { company: { contains: filters.query, mode: 'insensitive' } }
    ]
  }

  // Location filter
  if (filters.location) {
    where.location = { contains: filters.location, mode: 'insensitive' }
  }

  // Remote filter
  if (filters.remote !== undefined) {
    where.jobType = filters.remote ? 'REMOTE' : { in: ['ONSITE', 'HYBRID'] }
  }

  // Employment type filter
  if (filters.employmentType) {
    where.employmentType = filters.employmentType as any
  }

  // Salary range filter
  if (filters.salaryMin || filters.salaryMax) {
    where.AND = []
    if (filters.salaryMin) {
      where.AND.push({ salaryMax: { gte: filters.salaryMin } })
    }
    if (filters.salaryMax) {
      where.AND.push({ salaryMin: { lte: filters.salaryMax } })
    }
  }

  // Posted date filter
  if (filters.postedWithin) {
    const date = new Date()
    date.setDate(date.getDate() - filters.postedWithin)
    where.createdAt = { gte: date }
  }

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      include: {
        poster: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        _count: {
          select: {
            applications: true
          }
        }
      },
      take: filters.limit || 20,
      skip: filters.offset || 0,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.job.count({ where })
  ])

  return { jobs, total }
}

/**
 * Advanced content search (posts)
 */
export async function searchContent(
  filters: ContentSearchFilters,
  currentUserId?: string
): Promise<{ posts: any[]; total: number }> {
  const where: Prisma.PostWhereInput = {}

  // Text search
  if (filters.query) {
    where.content = { contains: filters.query, mode: 'insensitive' }
  }

  // Author filter
  if (filters.authorId) {
    where.authorId = filters.authorId
  }

  // Date range filter
  if (filters.fromDate || filters.toDate) {
    where.createdAt = {}
    if (filters.fromDate) {
      where.createdAt.gte = filters.fromDate
    }
    if (filters.toDate) {
      where.createdAt.lte = filters.toDate
    }
  }

  // Media filter
  if (filters.hasMedia) {
    where.media = {
      some: {}
    }
  }

  // Visibility filter (show public and user's posts if authenticated)
  if (currentUserId) {
    where.OR = [
      { visibility: 'PUBLIC' },
      { authorId: currentUserId }
    ]
  } else {
    where.visibility = 'PUBLIC'
  }

  // Determine orderBy based on sortBy
  let orderBy: Prisma.PostOrderByWithRelationInput = { createdAt: 'desc' }
  if (filters.sortBy === 'engagement') {
    // This is a simplified version; ideally you'd have an engagement score field
    orderBy = { reactions: { _count: 'desc' } }
  } else if (filters.sortBy === 'date') {
    orderBy = { createdAt: 'desc' }
  }

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: {
              select: {
                headline: true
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
      take: filters.limit || 20,
      skip: filters.offset || 0,
      orderBy
    }),
    prisma.post.count({ where })
  ])

  return { posts, total }
}

/**
 * Boolean query parser (simplified)
 * Supports: AND, OR, NOT, quoted phrases
 */
export function parseBooleanQuery(query: string): {
  must: string[]
  should: string[]
  mustNot: string[]
} {
  const must: string[] = []
  const should: string[] = []
  const mustNot: string[] = []

  // Extract quoted phrases
  const quotedPhrases = query.match(/"([^"]+)"/g) || []
  quotedPhrases.forEach(phrase => {
    must.push(phrase.replace(/"/g, ''))
  })

  // Remove quoted phrases from query
  let remaining = query.replace(/"([^"]+)"/g, '')

  // Extract NOT terms
  const notTerms = remaining.match(/NOT\s+(\w+)/g) || []
  notTerms.forEach(term => {
    mustNot.push(term.replace(/NOT\s+/, ''))
  })

  // Remove NOT terms
  remaining = remaining.replace(/NOT\s+\w+/g, '')

  // Extract OR terms
  const orTerms = remaining.split(/\s+OR\s+/).filter(Boolean)
  if (orTerms.length > 1) {
    orTerms.forEach(term => {
      const cleaned = term.trim().replace(/\s+AND\s+/g, ' ')
      should.push(cleaned)
    })
  } else {
    // Extract AND terms (default behavior)
    const andTerms = remaining.split(/\s+AND\s+|\s+/).filter(Boolean)
    andTerms.forEach(term => {
      if (term.trim() && term.trim() !== 'OR' && term.trim() !== 'AND') {
        must.push(term.trim())
      }
    })
  }

  return { must, should, mustNot }
}

/**
 * Global search across all types
 */
export async function globalSearch(
  query: string,
  currentUserId?: string,
  limit: number = 10
): Promise<{
  people: any[]
  jobs: any[]
  posts: any[]
}> {
  const [people, jobs, posts] = await Promise.all([
    searchPeople({ query, limit }, currentUserId),
    searchJobs({ query, limit }),
    searchContent({ query, limit, sortBy: 'relevance' }, currentUserId)
  ])

  return {
    people: people.users,
    jobs: jobs.jobs,
    posts: posts.posts
  }
}
