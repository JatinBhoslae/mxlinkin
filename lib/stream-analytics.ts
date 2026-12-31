import { prisma } from './prisma'

/**
 * Stream Analytics Service
 * Tracks viewer metrics and engagement in real-time
 */

export class StreamAnalyticsService {
  /**
   * Track viewer joining a stream
   */
  async trackViewerJoin(streamId: string, userId: string, streamType: string) {
    try {
      // Create or update viewer session
      const session = await prisma.viewerSession.create({
        data: {
          streamId,
          userId,
          isActive: true,
        },
      })

      // Update stream analytics - increment total viewers
      await prisma.streamAnalytics.upsert({
        where: { streamId },
        create: {
          streamId,
          streamType,
          totalViewers: 1,
          peakViewers: 1,
        },
        update: {
          totalViewers: { increment: 1 },
        },
      })

      return session
    } catch (error) {
      console.error('Error tracking viewer join:', error)
      return null
    }
  }

  /**
   * Track viewer leaving a stream
   */
  async trackViewerLeave(streamId: string, userId: string) {
    try {
      // Find active session
      const session = await prisma.viewerSession.findFirst({
        where: {
          streamId,
          userId,
          isActive: true,
        },
        orderBy: {
          joinedAt: 'desc',
        },
      })

      if (!session) return

      // Calculate watch time
      const watchTime = Math.floor(
        (Date.now() - session.joinedAt.getTime()) / 1000
      )

      // Update session
      await prisma.viewerSession.update({
        where: { id: session.id },
        data: {
          leftAt: new Date(),
          watchTime,
          isActive: false,
        },
      })

      // Update stream analytics
      await this.updateStreamAnalytics(streamId)
    } catch (error) {
      console.error('Error tracking viewer leave:', error)
    }
  }

  /**
   * Track chat message
   */
  async trackChatMessage(streamId: string, userId: string) {
    try {
      // Update active session
      await prisma.viewerSession.updateMany({
        where: {
          streamId,
          userId,
          isActive: true,
        },
        data: {
          chatMessages: { increment: 1 },
        },
      })

      // Update stream analytics
      await prisma.streamAnalytics.update({
        where: { streamId },
        data: {
          totalChatMessages: { increment: 1 },
        },
      })
    } catch (error) {
      console.error('Error tracking chat message:', error)
    }
  }

  /**
   * Track emoji reaction
   */
  async trackReaction(streamId: string, userId: string) {
    try {
      // Update active session
      await prisma.viewerSession.updateMany({
        where: {
          streamId,
          userId,
          isActive: true,
        },
        data: {
          reactions: { increment: 1 },
        },
      })

      // Update stream analytics
      await prisma.streamAnalytics.update({
        where: { streamId },
        data: {
          totalReactions: { increment: 1 },
        },
      })
    } catch (error) {
      console.error('Error tracking reaction:', error)
    }
  }

  /**
   * Update peak viewer count
   */
  async updatePeakViewers(streamId: string, currentViewerCount: number) {
    try {
      const analytics = await prisma.streamAnalytics.findUnique({
        where: { streamId },
      })

      if (!analytics) return

      if (currentViewerCount > analytics.peakViewers) {
        await prisma.streamAnalytics.update({
          where: { streamId },
          data: {
            peakViewers: currentViewerCount,
          },
        })
      }
    } catch (error) {
      console.error('Error updating peak viewers:', error)
    }
  }

  /**
   * Update stream analytics aggregates
   */
  private async updateStreamAnalytics(streamId: string) {
    try {
      // Get all viewer sessions for this stream
      const sessions = await prisma.viewerSession.findMany({
        where: { streamId },
      })

      if (sessions.length === 0) return

      // Calculate totals
      const totalWatchTime = sessions.reduce(
        (sum, s) => sum + s.watchTime,
        0
      )
      const averageWatchTime = Math.floor(totalWatchTime / sessions.length)

      // Update analytics
      await prisma.streamAnalytics.update({
        where: { streamId },
        data: {
          totalWatchTime,
          averageWatchTime,
        },
      })
    } catch (error) {
      console.error('Error updating stream analytics:', error)
    }
  }

  /**
   * Get stream analytics
   */
  async getStreamAnalytics(streamId: string) {
    try {
      const analytics = await prisma.streamAnalytics.findUnique({
        where: { streamId },
      })

      const sessions = await prisma.viewerSession.findMany({
        where: { streamId },
        include: {
          viewer: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: {
          joinedAt: 'desc',
        },
      })

      return {
        analytics,
        sessions,
      }
    } catch (error) {
      console.error('Error getting stream analytics:', error)
      return {
        analytics: null,
        sessions: [],
      }
    }
  }

  /**
   * Get viewer engagement score (0-100)
   */
  calculateEngagementScore(session: {
    watchTime: number
    chatMessages: number
    reactions: number
  }): number {
    // Base score from watch time (max 50 points for 30+ min)
    const watchScore = Math.min((session.watchTime / 1800) * 50, 50)

    // Chat engagement (25 points for 5+ messages)
    const chatScore = Math.min((session.chatMessages / 5) * 25, 25)

    // Reaction engagement (25 points for 10+ reactions)
    const reactionScore = Math.min((session.reactions / 10) * 25, 25)

    return Math.round(watchScore + chatScore + reactionScore)
  }
}

export const streamAnalytics = new StreamAnalyticsService()
