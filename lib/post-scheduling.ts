// Post Scheduling Service
import prisma from './prisma'

export async function publishScheduledPosts() {
  try {
    // Find all posts scheduled for now or earlier that haven't been published
    const now = new Date()

    const postsToPublish = await prisma.scheduledPost.findMany({
      where: {
        status: 'SCHEDULED',
        scheduledFor: {
          lte: now,
        },
      },
    })

    if (postsToPublish.length === 0) {
      console.log('[PostScheduling] No posts to publish')
      return { published: 0, failed: 0 }
    }

    console.log(`[PostScheduling] Publishing ${postsToPublish.length} scheduled posts`)

    let published = 0
    let failed = 0

    for (const scheduledPost of postsToPublish) {
      try {
        // Create the actual post
        const post = await prisma.post.create({
          data: {
            authorId: scheduledPost.userId,
            content: scheduledPost.content,
            visibility: scheduledPost.visibility,
          },
        })


        // Update scheduled post status
        await prisma.scheduledPost.update({
          where: { id: scheduledPost.id },
          data: {
            status: 'PUBLISHED',
            publishedPostId: post.id,
            publishedAt: now,
          },
        })

        published++
        console.log(`[PostScheduling] Published post ${post.id} (scheduled: ${scheduledPost.id})`)
      } catch (error) {
        failed++
        console.error(`[PostScheduling] Failed to publish post ${scheduledPost.id}:`, error)

        // Update status to failed
        try {
          await prisma.scheduledPost.update({
            where: { id: scheduledPost.id },
            data: { status: 'FAILED' },
          })
        } catch (updateError) {
          console.error(`[PostScheduling] Failed to update status for ${scheduledPost.id}:`, updateError)
        }
      }
    }

    console.log(`[PostScheduling] Completed: ${published} published, ${failed} failed`)
    return { published, failed }
  } catch (error) {
    console.error('[PostScheduling] Fatal error:', error)
    throw error
  }
}

export async function getScheduledPostStats() {
  try {
    const stats = {
      totalScheduled: await prisma.scheduledPost.count({ where: { status: 'SCHEDULED' } }),
      totalPublished: await prisma.scheduledPost.count({ where: { status: 'PUBLISHED' } }),
      totalFailed: await prisma.scheduledPost.count({ where: { status: 'FAILED' } }),
      upcomingInNext24h: await prisma.scheduledPost.count({
        where: {
          status: 'SCHEDULED',
          scheduledFor: {
            lte: new Date(Date.now() + 24 * 60 * 60 * 1000),
            gte: new Date(),
          },
        },
      }),
    }

    return stats
  } catch (error) {
    console.error('[PostScheduling] Failed to get stats:', error)
    return { totalScheduled: 0, totalPublished: 0, totalFailed: 0, upcomingInNext24h: 0 }
  }
}
