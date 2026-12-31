export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { cache } from '@/lib/redis'
import { indexPostsBatch, indexUsersBatch, indexJobsBatch, reindexEverything } from '@/lib/search'

const CRON_SECRET = process.env.CRON_SECRET || 'your-secret-key'

/**
 * POST /api/cron/sync-search - Sync search indices with database
 * Runs every 30 minutes to keep search indexes up-to-date
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authorization = request.headers.get('authorization')
    if (authorization !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    console.log('🔍 Starting search index sync...')
    const startTime = Date.now()

    // Get recently updated posts (last 30 minutes)
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000)
    const recentPosts = await prisma.post.findMany({
      where: {
        updatedAt: {
          gte: thirtyMinutesAgo
        }
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true,
            profile: { select: { headline: true } }
          }
        },
        media: true,
        _count: {
          select: {
            reactions: true,
            comments: true,
            shares: true
          }
        }
      }
    });

    // Index recent posts
    if (recentPosts.length > 0) {
      console.log(`📝 Indexing ${recentPosts.length} recent posts...`)
      
      const searchablePosts = recentPosts.map(post => ({
        objectID: post.id,
        id: post.id,
        content: post.content,
        authorId: post.authorId,
        authorName: post.author.name || '',
        authorHeadline: post.author.profile?.headline || '',
        createdAt: post.createdAt.toISOString(),
        likesCount: post._count.reactions || 0,
        commentsCount: post._count.comments || 0,
        sharesCount: post._count.shares || 0,
        visibility: post.visibility,
        hashtags: extractHashtags(post.content)
      }))

      await indexPostsBatch(searchablePosts)
    }

    // Get recently updated users
    const recentUsers = await prisma.user.findMany({
      where: {
        updatedAt: {
          gte: thirtyMinutesAgo
        },
        status: 'ACTIVE'
      },
      include: {
        profile: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true
          }
        }
      }
    })

    // Index recent users
    if (recentUsers.length > 0) {
      console.log(`👥 Indexing ${recentUsers.length} recent users...`)
      
      const searchableUsers = recentUsers.map(user => ({
        objectID: user.id,
        id: user.id,
        name: user.name || '',
        email: user.email || '',
        headline: user.profile?.headline || '',
        location: user.profile?.location || '',
        about: user.profile?.about || '',
        followersCount: user._count.followers,
        followingCount: user._count.following,
        postCount: user._count.posts,
        skills: [],
        industries: [],
        createdAt: user.createdAt.toISOString()
      }))
      await indexUsersBatch(searchableUsers)
    }

    // Get recently updated jobs
    const recentJobs = await prisma.job.findMany({
      where: {
        updatedAt: {
          gte: thirtyMinutesAgo
        },
        status: 'OPEN'
      }
    })

    // Index recent jobs
    if (recentJobs.length > 0) {
      console.log(`💼 Indexing ${recentJobs.length} recent jobs...`)
      
      const searchableJobs = recentJobs.map(job => ({
        objectID: job.id,
        id: job.id,
        title: job.title,
        description: job.description || '',
        companyId: job.posterId,
        companyName: job.company,
        location: job.location || '',
        jobType: job.jobType,
        level: '',
        salary: job.salaryMin && job.salaryMax
          ? `${job.salaryCurrency ?? 'USD'} ${job.salaryMin}–${job.salaryMax}`
          : '',
        skills: job.requiredSkills,
        industries: [],
        applicationsCount: 0,
        postedAt: job.createdAt.toISOString()
      }))
      await indexJobsBatch(searchableJobs)
    }

    const duration = Date.now() - startTime
    console.log(`✅ Search index sync completed in ${duration}ms`)
    console.log(`   📝 Posts: ${recentPosts.length}`)
    console.log(`   👥 Users: ${recentUsers.length}`)
    console.log(`   💼 Jobs: ${recentJobs.length}`)

    // Invalidate search cache
    await cache.delPattern('search:*')

    return NextResponse.json({
      success: true,
      message: 'Search index sync completed',
      stats: {
        posts: recentPosts.length,
        users: recentUsers.length,
        jobs: recentJobs.length,
        duration: `${duration}ms`
      }
    })
  } catch (error) {
    console.error('❌ Search index sync failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Search sync failed'
      },
      { status: 500 }
    );
  }
}

/**
 * Extract hashtags from content
 */
function extractHashtags(content: string): string[] {
  const hashtagRegex = /#[\w\u0590-\u05ff]+/g
  const matches = content.match(hashtagRegex)
  return matches ? matches.map(tag => tag.substring(1).toLowerCase()) : []
}
