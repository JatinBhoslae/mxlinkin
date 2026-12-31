// @ts-nocheck
/**
 * Live Streaming Service
 * Real-time course streaming with HLS support, chat integration, and participant management
 */

import { prisma } from '@/lib/db'
import { EventEmitter } from 'events'

export enum StreamStatus {
  SCHEDULED = 'SCHEDULED',
  LIVE = 'LIVE',
  PAUSED = 'PAUSED',
  ENDED = 'ENDED',
  ARCHIVED = 'ARCHIVED'
}

export enum StreamQuality {
  AUDIO_ONLY = '64k',
  MOBILE = '500k',
  SD = '1500k',
  HD = '5000k',
  FULL_HD = '8000k'
}

export interface StreamSession {
  id: string
  courseId: string
  instructorId: string
  title: string
  description?: string
  status: StreamStatus
  quality: StreamQuality
  startTime: Date
  endTime?: Date
  duration: number // in seconds
  viewerCount: number
  peakViewers: number
  hlsUrl?: string
  rtmpUrl?: string
  recordingId?: string
  createdAt: Date
  updatedAt: Date
}

export interface StreamParticipant {
  id: string
  streamId: string
  userId: string
  role: 'instructor' | 'viewer' | 'moderator'
  joinedAt: Date
  leftAt?: Date
  durationWatched: number
  devices: string[]
  quality: StreamQuality
}

export interface StreamMessage {
  id: string
  streamId: string
  userId: string
  message: string
  timestamp: Date
  reactions?: string[]
  pinned: boolean
}

export interface StreamAnalytics {
  streamId: string
  totalViewers: number
  uniqueViewers: number
  peakConcurrentViewers: number
  totalDuration: number
  averageWatchDuration: number
  engagementScore: number
  chatMessages: number
  reactions: number
  viewerRetention: number[]
}

export interface StreamSchedule {
  courseId: string
  title: string
  description?: string
  scheduledStartTime: Date
  duration: number
  instructorId: string
  maxViewers?: number
  allowChat: boolean
  allowReactions: boolean
  recordingEnabled: boolean
}

export class LiveStreamingService extends EventEmitter {
  private activeStreams: Map<string, StreamSession> = new Map()
  private streamParticipants: Map<string, Set<string>> = new Map()

  /**
   * Schedule a live stream for a course
   */
  async scheduleStream(
    schedule: StreamSchedule
  ): Promise<StreamSession> {
    try {
      const stream = await prisma.liveStream.create({
        data: {
          courseId: schedule.courseId,
          instructorId: schedule.instructorId,
          title: schedule.title,
          description: schedule.description,
          status: StreamStatus.SCHEDULED,
          quality: StreamQuality.HD,
          startTime: schedule.scheduledStartTime,
          duration: schedule.duration,
          viewerCount: 0,
          peakViewers: 0
        }
      })

      this.emit('stream:scheduled', {
        streamId: stream.id,
        courseId: schedule.courseId,
        scheduledTime: schedule.scheduledStartTime,
        duration: schedule.duration
      })

      return stream
    } catch (error) {
      console.error('Failed to schedule stream:', error)
      throw error
    }
  }

  /**
   * Start a live stream and generate RTMP/HLS URLs
   */
  async startStream(
    streamId: string,
    instructorId: string
  ): Promise<StreamSession> {
    try {
      // Verify instructor ownership
      const stream = await prisma.liveStream.findUnique({
        where: { id: streamId }
      })

      if (!stream || stream.instructorId !== instructorId) {
        throw new Error('Unauthorized: You do not own this stream')
      }

      // Generate streaming URLs (integrate with Mux, AWS IVS, or similar)
      const rtmpUrl = `rtmp://${process.env.STREAMING_RTMP_URL || 'streaming.example.com'}/live/${streamId}`
      const hlsUrl = `https://${process.env.STREAMING_HLS_URL || 'streaming.example.com'}/hls/${streamId}/master.m3u8`

      // Start stream
      const started = await prisma.liveStream.update({
        where: { id: streamId },
        data: {
          status: StreamStatus.LIVE,
          rtmpUrl,
          hlsUrl,
          startTime: new Date()
        }
      })

      this.activeStreams.set(streamId, started)
      this.streamParticipants.set(streamId, new Set())

      this.emit('stream:started', {
        streamId,
        instructorId,
        rtmpUrl,
        hlsUrl
      })

      return started
    } catch (error) {
      console.error('Failed to start stream:', error)
      throw error
    }
  }

  /**
   * End a live stream
   */
  async endStream(
    streamId: string,
    instructorId: string
  ): Promise<StreamSession> {
    try {
      const stream = await prisma.liveStream.findUnique({
        where: { id: streamId }
      })

      if (!stream || stream.instructorId !== instructorId) {
        throw new Error('Unauthorized: You do not own this stream')
      }

      const ended = await prisma.liveStream.update({
        where: { id: streamId },
        data: {
          status: StreamStatus.ENDED,
          endTime: new Date()
        }
      })

      // Calculate final analytics
      const analytics = await this.getStreamAnalytics(streamId)

      this.activeStreams.delete(streamId)
      this.streamParticipants.delete(streamId)

      this.emit('stream:ended', {
        streamId,
        instructorId,
        analytics
      })

      return ended
    } catch (error) {
      console.error('Failed to end stream:', error)
      throw error
    }
  }

  /**
   * Join a live stream
   */
  async joinStream(
    streamId: string,
    userId: string,
    quality: StreamQuality = StreamQuality.HD
  ): Promise<StreamParticipant> {
    try {
      const stream = this.activeStreams.get(streamId)

      if (!stream) {
        throw new Error('Stream is not currently active')
      }

      // Add participant
      const participant = await prisma.streamParticipant.create({
        data: {
          streamId,
          userId,
          role: 'viewer',
          joinedAt: new Date(),
          durationWatched: 0,
          quality
        }
      })

      // Update participant set
      const participants = this.streamParticipants.get(streamId) || new Set()
      participants.add(userId)
      this.streamParticipants.set(streamId, participants)

      // Update viewer count
      const viewerCount = participants.size
      await prisma.liveStream.update({
        where: { id: streamId },
        data: {
          viewerCount,
          peakViewers: Math.max(stream.peakViewers, viewerCount)
        }
      })

      this.emit('viewer:joined', {
        streamId,
        userId,
        totalViewers: viewerCount
      })

      return participant
    } catch (error) {
      console.error('Failed to join stream:', error)
      throw error
    }
  }

  /**
   * Leave a live stream
   */
  async leaveStream(
    streamId: string,
    userId: string
  ): Promise<void> {
    try {
      const participant = await prisma.streamParticipant.findFirst({
        where: { streamId, userId }
      })

      if (!participant) {
        return
      }

      // Update participant
      const now = new Date()
      const durationWatched = Math.floor(
        (now.getTime() - participant.joinedAt.getTime()) / 1000
      )

      await prisma.streamParticipant.update({
        where: { id: participant.id },
        data: {
          leftAt: now,
          durationWatched: durationWatched
        }
      })

      // Update participant set
      const participants = this.streamParticipants.get(streamId)
      if (participants) {
        participants.delete(userId)
        this.streamParticipants.set(streamId, participants)

        // Update viewer count
        await prisma.liveStream.update({
          where: { id: streamId },
          data: { viewerCount: participants.size }
        })
      }

      this.emit('viewer:left', {
        streamId,
        userId,
        durationWatched
      })
    } catch (error) {
      console.error('Failed to leave stream:', error)
    }
  }

  /**
   * Send a chat message during stream
   */
  async sendChatMessage(
    streamId: string,
    userId: string,
    message: string
  ): Promise<StreamMessage> {
    try {
      const stream = await prisma.liveStream.findUnique({
        where: { id: streamId }
      })

      if (!stream) {
        throw new Error('Stream not found')
      }

      if (stream.status !== StreamStatus.LIVE) {
        throw new Error('Chat is only available during live streams')
      }

      // Profanity check and content moderation (simplified)
      const cleanMessage = this.moderateContent(message)

      const chatMessage = await prisma.streamMessage.create({
        data: {
          streamId,
          userId,
          message: cleanMessage,
          timestamp: new Date(),
          pinned: false
        }
      })

      this.emit('chat:message', {
        streamId,
        userId,
        message: cleanMessage
      })

      return chatMessage
    } catch (error) {
      console.error('Failed to send chat message:', error)
      throw error
    }
  }

  /**
   * Add reaction (emoji) during stream
   */
  async addReaction(
    streamId: string,
    userId: string,
    emoji: string
  ): Promise<void> {
    try {
      const stream = await prisma.liveStream.findUnique({
        where: { id: streamId }
      })

      if (!stream || stream.status !== StreamStatus.LIVE) {
        throw new Error('Cannot add reactions to inactive streams')
      }

      // Validate emoji (allow specific emojis only)
      const allowedEmojis = ['👍', '❤️', '😂', '🔥', '👏', '🎉', '✨', '💯']
      if (!allowedEmojis.includes(emoji)) {
        throw new Error('Reaction not allowed')
      }

      this.emit('reaction:added', {
        streamId,
        userId,
        emoji,
        timestamp: new Date()
      })
    } catch (error) {
      console.error('Failed to add reaction:', error)
      throw error
    }
  }

  /**
   * Pin/unpin a chat message
   */
  async pinMessage(
    streamId: string,
    messageId: string,
    instructorId: string,
    pin: boolean = true
  ): Promise<StreamMessage> {
    try {
      const stream = await prisma.liveStream.findUnique({
        where: { id: streamId }
      })

      if (!stream || stream.instructorId !== instructorId) {
        throw new Error('Unauthorized: Only stream instructor can pin messages')
      }

      const message = await prisma.streamMessage.update({
        where: { id: messageId },
        data: { pinned: pin }
      })

      this.emit('message:pinned', {
        streamId,
        messageId,
        pinned: pin
      })

      return message
    } catch (error) {
      console.error('Failed to pin message:', error)
      throw error
    }
  }

  /**
   * Get active stream details
   */
  async getStreamDetails(streamId: string): Promise<StreamSession | null> {
    try {
      return await prisma.liveStream.findUnique({
        where: { id: streamId }
      })
    } catch (error) {
      console.error('Failed to get stream details:', error)
      return null
    }
  }

  /**
   * Get current participants in a stream
   */
  async getStreamParticipants(
    streamId: string,
    limit: number = 100
  ): Promise<StreamParticipant[]> {
    try {
      return await prisma.streamParticipant.findMany({
        where: {
          streamId,
          leftAt: null
        },
        take: limit,
        orderBy: { joinedAt: 'asc' }
      })
    } catch (error) {
      console.error('Failed to get stream participants:', error)
      return []
    }
  }

  /**
   * Get stream chat messages
   */
  async getStreamMessages(
    streamId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<StreamMessage[]> {
    try {
      return await prisma.streamMessage.findMany({
        where: { streamId },
        orderBy: { timestamp: 'desc' },
        take: limit,
        skip: offset
      })
    } catch (error) {
      console.error('Failed to get stream messages:', error)
      return []
    }
  }

  /**
   * Get stream analytics
   */
  async getStreamAnalytics(streamId: string): Promise<StreamAnalytics> {
    try {
      const stream = await prisma.liveStream.findUnique({
        where: { id: streamId }
      })

      if (!stream) {
        throw new Error('Stream not found')
      }

      // Get participants
      const participants = await prisma.streamParticipant.findMany({
        where: { streamId }
      })

      const totalViewers = participants.length
      const uniqueViewers = new Set(participants.map(p => p.userId)).size
      const peakConcurrentViewers = stream.peakViewers
      const durationMinutes = (stream.endTime ? stream.endTime.getTime() : Date.now()) - stream.startTime.getTime()
      const totalDuration = Math.floor(durationMinutes / 1000 / 60) // in minutes

      const avgWatchDuration = totalViewers > 0
        ? participants.reduce((sum, p) => sum + p.durationWatched, 0) / totalViewers
        : 0

      // Get engagement
      const messages = await prisma.streamMessage.count({
        where: { streamId }
      })

      // Calculate engagement score (0-100)
      const engagementScore = Math.min(
        (messages / Math.max(totalViewers, 1)) * 100,
        100
      )

      // Get viewer retention (simplified)
      const retention = this.calculateRetention(participants)

      return {
        streamId,
        totalViewers,
        uniqueViewers,
        peakConcurrentViewers,
        totalDuration,
        averageWatchDuration: Math.round(avgWatchDuration),
        engagementScore: Math.round(engagementScore),
        chatMessages: messages,
        reactions: 0, // placeholder
        viewerRetention: retention
      }
    } catch (error) {
      console.error('Failed to get stream analytics:', error)
      throw error
    }
  }

  /**
   * Moderate chat content (simple profanity filter)
   */
  private moderateContent(message: string): string {
    // Simple profanity filter - in production use a more robust solution
    const profanities = ['badword1', 'badword2']
    let cleaned = message

    for (const word of profanities) {
      const regex = new RegExp(word, 'gi')
      cleaned = cleaned.replace(regex, '*'.repeat(word.length))
    }

    return cleaned
  }

  /**
   * Calculate viewer retention data
   */
  private calculateRetention(participants: any[]): number[] {
    // Simplified retention calculation - would be more complex in production
    const retention: number[] = []

    if (participants.length === 0) {
      return [0]
    }

    const sortedByDuration = participants.sort((a, b) => b.durationWatched - a.durationWatched)
    const maxDuration = sortedByDuration[0].durationWatched || 1

    for (let i = 0; i < 10; i++) {
      const threshold = (maxDuration / 10) * (i + 1)
      const retained = participants.filter(p => p.durationWatched >= threshold).length
      const retentionPercent = (retained / participants.length) * 100
      retention.push(Math.round(retentionPercent))
    }

    return retention
  }
}
