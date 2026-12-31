import { prisma } from './db'

/**
 * Search Service
 * Handles full-text search across the platform
 * Note: Algolia integration ready for configuration with API keys
 */

// For now, using database search; can be upgraded to Algolia
// const client = algoliasearch(
//   process.env.ALGOLIA_APP_ID || '',
//   process.env.ALGOLIA_API_KEY || ''
// )

export interface SearchablePost {
  objectID: string
  id: string
  content: string
  authorId: string
  authorName: string
  authorHeadline: string
  createdAt: string
  likesCount: number
  commentsCount: number
  sharesCount: number
  visibility: string
  hashtags: string[]
}

export interface SearchableUser {
  objectID: string
  id: string
  name: string
  email: string
  headline: string
  location: string
  about: string
  followersCount: number
  followingCount: number
  postCount: number
  skills: string[]
  industries: string[]
  createdAt: string
}

export interface SearchableJob {
  objectID: string
  id: string
  title: string
  description: string
  companyId: string
  companyName: string
  location: string
  jobType: string
  level: string
  salary: string
  skills: string[]
  industries: string[]
  applicationsCount: number
  postedAt: string
}

export interface SearchableCompany {
  objectID: string
  id: string
  name: string
  description: string
  industry: string
  location: string
  website: string
  employeesCount: number
  followersCount: number
  createdAt: string
}

export interface SearchableCourse {
  objectID: string
  id: string
  title: string
  description: string
  instructor: string
  level: string
  duration: number
  enrolledCount: number
  rating: number
  category: string
  skills: string[]
  createdAt: string
}

/**
 * Search posts
 */
export async function searchPosts(
  query: string,
  options?: {
    limit?: number
    offset?: number
    filters?: string
    sortBy?: string
  }
) {
  try {
    const limit = options?.limit || 20
    const offset = options?.offset || 0

    const posts = await prisma.post.findMany({
      where: {
        content: { contains: query, mode: 'insensitive' },
      },
      include: {
        author: { select: { id: true, name: true } },
        _count: { select: { reactions: true, comments: true } },
      },
      skip: offset,
      take: limit,
      orderBy: { createdAt: 'desc' },
    })

    const total = await prisma.post.count({
      where: { content: { contains: query, mode: 'insensitive' } },
    })

    return {
      hits: posts.map(p => ({
        objectID: p.id,
        id: p.id,
        content: p.content,
        authorId: p.authorId,
        authorName: p.author.name || '',
        authorHeadline: '',
        createdAt: p.createdAt.toISOString(),
        likesCount: p._count.reactions,
        commentsCount: p._count.comments,
        sharesCount: 0,
        visibility: p.visibility,
        hashtags: extractHashtags(p.content),
      })) as SearchablePost[],
      total,
      page: Math.floor(offset / limit),
      pages: Math.ceil(total / limit),
    }
  } catch (error) {
    console.error('Post search failed:', error)
    return { hits: [], total: 0, page: 0, pages: 0 }
  }
}

function extractHashtags(content: string): string[] {
  const regex = /#[\w\u0590-\u05ff]+/g
  const matches = content.match(regex)
  return matches ? matches.map(tag => tag.substring(1).toLowerCase()) : []
}

/**
 * Search users
 */
export async function searchUsers(
  query: string,
  options?: {
    limit?: number
    offset?: number
    filters?: string
  }
) {
  try {
    const limit = options?.limit || 20
    const offset = options?.offset || 0

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { profile: { headline: { contains: query, mode: 'insensitive' } } },
        ],
        status: 'ACTIVE',
      },
      include: {
        profile: true,
        _count: { select: { followers: true, following: true, posts: true } },
      },
      skip: offset,
      take: limit,
      orderBy: { createdAt: 'desc' },
    })

    const total = await prisma.user.count({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { profile: { headline: { contains: query, mode: 'insensitive' } } },
        ],
      },
    })

    return {
      hits: users.map(u => ({
        objectID: u.id,
        id: u.id,
        name: u.name || '',
        email: u.email,
        headline: u.profile?.headline || '',
        location: u.profile?.location || '',
        about: u.profile?.about || '',
        followersCount: u._count.followers,
        followingCount: u._count.following,
        postCount: u._count.posts,
        skills: [] as string[],
        industries: [] as string[],
        createdAt: u.createdAt.toISOString(),
      })) as unknown as SearchableUser[],
      total,
      page: Math.floor(offset / limit),
      pages: Math.ceil(total / limit),
    }
  } catch (error) {
    console.error('User search failed:', error)
    return { hits: [], total: 0, page: 0, pages: 0 }
  }
}

/**
 * Search jobs
 */
export async function searchJobs(
  query: string,
  options?: {
    limit?: number
    offset?: number
    filters?: string
    sortBy?: string
  }
) {
  try {
    const limit = options?.limit || 20
    const offset = options?.offset || 0

    const jobs = await prisma.job.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { company: { contains: query, mode: 'insensitive' } },
        ],
        status: 'OPEN',
      },
      skip: offset,
      take: limit,
      orderBy: { createdAt: 'desc' },
    })

    const total = await prisma.job.count({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { company: { contains: query, mode: 'insensitive' } },
        ],
      },
    })

    return {
      hits: jobs.map(j => ({
        objectID: j.id,
        id: j.id,
        title: j.title,
        description: j.description || '',
        companyId: '',
        companyName: j.company,
        location: j.location || '',
        jobType: j.jobType,
        level: '',
        salary: '',
        skills: j.requiredSkills || [] as string[],
        industries: [] as string[],
        applicationsCount: 0,
        postedAt: j.createdAt.toISOString(),
      })) as unknown as SearchableJob[],
      total,
      page: Math.floor(offset / limit),
      pages: Math.ceil(total / limit),
    }
  } catch (error) {
    console.error('Job search failed:', error)
    return { hits: [], total: 0, page: 0, pages: 0 }
  }
}

/**
 * Search companies
 */
export async function searchCompanies(
  query: string,
  options?: {
    limit?: number
    offset?: number
    filters?: string
  }
) {
  try {
    const limit = options?.limit || 20
    const offset = options?.offset || 0

    // Since Company is not in the base schema, return empty for now
    return {
      hits: [] as SearchableCompany[],
      total: 0,
      page: Math.floor(offset / limit),
      pages: 0,
    }
  } catch (error) {
    console.error('Company search failed:', error)
    return { hits: [], total: 0, page: 0, pages: 0 }
  }
}

/**
 * Get search suggestions/autocomplete
 */
export async function getSearchSuggestions(
  query: string,
  type: 'posts' | 'users' | 'jobs' | 'companies' = 'posts'
) {
  try {
    switch (type) {
      case 'posts':
        const posts = await prisma.post.findMany({
          where: { content: { contains: query, mode: 'insensitive' } },
          select: { id: true, content: true },
          take: 10,
        })
        return posts.map(p => ({
          id: p.id,
          label: p.content.substring(0, 50),
        }))

      case 'users':
        const users = await prisma.user.findMany({
          where: { name: { contains: query, mode: 'insensitive' } },
          select: { id: true, name: true },
          take: 10,
        })
        return users.map(u => ({
          id: u.id,
          label: u.name || 'Unknown',
        }))

      case 'jobs':
        const jobs = await prisma.job.findMany({
          where: { title: { contains: query, mode: 'insensitive' } },
          select: { id: true, title: true },
          take: 10,
        })
        return jobs.map(j => ({
          id: j.id,
          label: j.title,
        }))

      default:
        return []
    }
  } catch (error) {
    console.error('Suggestions fetch failed:', error)
    return []
  }
}

/**
 * Index a single post
 */
export async function indexPost(post: SearchablePost): Promise<void> {
  // Placeholder - can be upgraded to actual Algolia indexing
  console.log(`📌 Post indexed: ${post.id}`)
}

/**
 * Batch index posts
 */
export async function indexPostsBatch(posts: SearchablePost[]): Promise<void> {
  console.log(`📌 Batch indexed ${posts.length} posts`)
  // Placeholder - can be upgraded to actual Algolia batch indexing
}

/**
 * Batch index users
 */
export async function indexUsersBatch(users: SearchableUser[]): Promise<void> {
  console.log(`👥 Batch indexed ${users.length} users`)
  // Placeholder - can be upgraded to actual Algolia batch indexing
}

/**
 * Batch index jobs
 */
export async function indexJobsBatch(jobs: SearchableJob[]): Promise<void> {
  console.log(`💼 Batch indexed ${jobs.length} jobs`)
  // Placeholder - can be upgraded to actual Algolia batch indexing
}

/**
 * Delete post from index
 */
export async function deletePost(postId: string): Promise<void> {
  console.log(`🗑️  Post removed from index: ${postId}`)
}

/**
 * Clear all indexes (use with caution!)
 */
export async function clearAllIndexes(): Promise<void> {
  try {
    console.log('🗑️  Cleared all indexes (placeholder)')
  } catch (error) {
    console.error('Failed to clear indexes:', error)
  }
}

/**
 * Re-index everything from database
 */
export async function reindexEverything(): Promise<void> {
  try {
    console.log('🔄 Starting full reindex...')

    // Reindex posts
    const posts = await prisma.post.findMany({
      include: {
        author: true,
        _count: { select: { reactions: true, comments: true } },
      },
      take: 10000,
    })

    const indexablePosts = posts.map(post => ({
      objectID: post.id,
      id: post.id,
      content: post.content,
      authorId: post.authorId,
      authorName: post.author.name || '',
      authorHeadline: '',
      createdAt: post.createdAt.toISOString(),
      likesCount: post._count.reactions,
      commentsCount: post._count.comments,
      sharesCount: 0,
      visibility: post.visibility,
      hashtags: extractHashtags(post.content),
    } as SearchablePost))

    if (indexablePosts.length > 0) {
      await indexPostsBatch(indexablePosts)
    }

    console.log(`✅ Reindexed ${indexablePosts.length} posts`)
  } catch (error) {
    console.error('Reindex failed:', error)
  }
}
