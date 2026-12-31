/**
 * Background Job Queue
 * - Email queue processing
 * - Notification batching
 * - Analytics aggregation
 * - Data cleanup jobs
 */

interface Job {
  id: string
  type: string
  data: any
  createdAt: Date
  attempts: number
  maxAttempts: number
}

class JobQueue {
  private jobs: Map<string, Job> = new Map()
  private processing = false
  private interval: NodeJS.Timeout | null = null

  /**
   * Add a job to the queue
   */
  async add(type: string, data: any, maxAttempts: number = 3): Promise<string> {
    const job: Job = {
      id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      createdAt: new Date(),
      attempts: 0,
      maxAttempts
    }

    this.jobs.set(job.id, job)
    console.log(`Job added: ${job.id} (${type})`)

    // Start processing if not already running
    if (!this.processing) {
      this.startProcessing()
    }

    return job.id
  }

  /**
   * Process jobs in queue
   */
  private async processJob(job: Job): Promise<boolean> {
    console.log(`Processing job: ${job.id} (${job.type})`)

    try {
      switch (job.type) {
        case 'send-email':
          await this.processSendEmail(job.data)
          break

        case 'batch-notifications':
          await this.processBatchNotifications(job.data)
          break

        case 'aggregate-analytics':
          await this.processAggregateAnalytics(job.data)
          break

        case 'cleanup-data':
          await this.processCleanupData(job.data)
          break

        case 'update-search-index':
          await this.processUpdateSearchIndex(job.data)
          break

        default:
          console.log(`Unknown job type: ${job.type}`)
          return false
      }

      console.log(`Job completed: ${job.id}`)
      return true
    } catch (error) {
      console.error(`Job failed: ${job.id}`, error)
      return false
    }
  }

  /**
   * Start processing jobs
   */
  private startProcessing() {
    if (this.interval) return

    this.processing = true
    this.interval = setInterval(async () => {
      const jobs = Array.from(this.jobs.values())

      // Process jobs one at a time (can be parallelized)
      for (const job of jobs) {
        job.attempts++

        const success = await this.processJob(job)

        if (success) {
          this.jobs.delete(job.id)
        } else if (job.attempts >= job.maxAttempts) {
          console.error(`Job failed permanently: ${job.id}`)
          this.jobs.delete(job.id)
        }
      }

      // Stop processing if queue is empty
      if (this.jobs.size === 0) {
        this.stopProcessing()
      }
    }, 5000) // Process every 5 seconds
  }

  /**
   * Stop processing jobs
   */
  private stopProcessing() {
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
    this.processing = false
  }

  /**
   * Job processors
   */

  private async processSendEmail(data: {
    to: string
    subject: string
    html: string
  }): Promise<void> {
    // Import and use email service
    const { emailService } = await import('./email-service')
    await emailService.sendEmail({
      to: data.to,
      subject: data.subject,
      html: data.html,
      text: ''
    })
  }

  private async processBatchNotifications(data: {
    userId: string
    notifications: any[]
  }): Promise<void> {
    const { prisma } = await import('./db')

    // Create notifications in batch
    await prisma.notification.createMany({
      data: data.notifications.map(n => ({
        userId: data.userId,
        type: n.type,
        content: n.content,
        readAt: null
      }))
    })
  }

  private async processAggregateAnalytics(data: {
    userId: string
    date: Date
  }): Promise<void> {
    // Aggregate user analytics for a specific date
    // This would calculate daily stats and store them
    console.log(`Aggregating analytics for user ${data.userId} on ${data.date}`)

    // In a real implementation, you would:
    // 1. Get all profile views, post engagements, etc. for that day
    // 2. Calculate metrics
    // 3. Store in an analytics summary table
  }

  private async processCleanupData(data: {
    type: 'old-notifications' | 'expired-sessions' | 'temp-files'
    daysOld: number
  }): Promise<void> {
    const { prisma } = await import('./db')
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - data.daysOld)

    switch (data.type) {
      case 'old-notifications':
        await prisma.notification.deleteMany({
          where: {
            createdAt: { lt: cutoffDate },
            read: true
          }
        })
        break

      case 'expired-sessions':
        await prisma.session.deleteMany({
          where: {
            expires: { lt: new Date() }
          }
        })
        break

      case 'temp-files':
        // Clean up temporary files
        console.log('Cleaning up temp files...')
        break
    }
  }

  private async processUpdateSearchIndex(data: {
    type: 'user' | 'post' | 'job'
    id: string
  }): Promise<void> {
    // Update search index for the given entity
    // In a real implementation, this would update Elasticsearch, Algolia, etc.
    console.log(`Updating search index for ${data.type} ${data.id}`)
  }

  /**
   * Get queue status
   */
  getStatus(): {
    queueSize: number
    processing: boolean
    jobs: Array<{ id: string; type: string; attempts: number }>
  } {
    return {
      queueSize: this.jobs.size,
      processing: this.processing,
      jobs: Array.from(this.jobs.values()).map(j => ({
        id: j.id,
        type: j.type,
        attempts: j.attempts
      }))
    }
  }
}

// Singleton instance
export const jobQueue = new JobQueue()

/**
 * Helper functions to queue common jobs
 */

export async function queueEmail(to: string, subject: string, html: string): Promise<string> {
  return jobQueue.add('send-email', { to, subject, html })
}

export async function queueNotifications(userId: string, notifications: any[]): Promise<string> {
  return jobQueue.add('batch-notifications', { userId, notifications })
}

export async function queueAnalyticsAggregation(userId: string, date: Date): Promise<string> {
  return jobQueue.add('aggregate-analytics', { userId, date })
}

export async function queueDataCleanup(
  type: 'old-notifications' | 'expired-sessions' | 'temp-files',
  daysOld: number = 30
): Promise<string> {
  return jobQueue.add('cleanup-data', { type, daysOld })
}

export async function queueSearchIndexUpdate(
  type: 'user' | 'post' | 'job',
  id: string
): Promise<string> {
  return jobQueue.add('update-search-index', { type, id })
}
