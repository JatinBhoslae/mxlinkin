import { prisma } from './db'
import { logAuditEvent } from './audit'

export type ModQueuePriority = 'low' | 'medium' | 'high' | 'critical'
export type ModQueueStatus = 'pending' | 'in_review' | 'resolved' | 'escalated'

export async function addToModerationQueue(
  reportId: string,
  contentType: string,
  contentId: string,
  priority: ModQueuePriority = 'medium'
) {
  const slaDays = priority === 'critical' ? 0.25 : priority === 'high' ? 1 : priority === 'medium' ? 3 : 7
  const slaDeadline = new Date()
  slaDeadline.setDate(slaDeadline.getDate() + slaDays)

  await prisma.$executeRaw`
    INSERT INTO "ModerationQueue" ("reportId", "contentType", "contentId", "priority", "slaDeadline")
    VALUES (${reportId}::uuid, ${contentType}, ${contentId}::uuid, ${priority}, ${slaDeadline})
  `
}

export async function getModerationQueue(status?: ModQueueStatus, limit = 50) {
  if (status) {
    return await prisma.$queryRaw<any[]>`
      SELECT mq.*, r."reason", r."description", r."reporterId"
      FROM "ModerationQueue" mq
      LEFT JOIN "Report" r ON mq."reportId" = r."id"
      WHERE mq."status" = ${status}
      ORDER BY mq."priority" DESC, mq."slaDeadline" ASC
      LIMIT ${limit}
    `
  }

  return await prisma.$queryRaw<any[]>`
    SELECT mq.*, r."reason", r."description", r."reporterId"
    FROM "ModerationQueue" mq
    LEFT JOIN "Report" r ON mq."reportId" = r."id"
    ORDER BY mq."priority" DESC, mq."slaDeadline" ASC
    LIMIT ${limit}
  `
}

export async function assignModerationItem(queueId: string, moderatorId: string) {
  await prisma.$executeRaw`
    UPDATE "ModerationQueue"
    SET "assignedTo" = ${moderatorId}::uuid, "status" = 'in_review'
    WHERE "id" = ${queueId}::uuid
  `
}

export async function bulkResolveModerationItems(
  queueIds: string[],
  moderatorId: string,
  action: 'WARN' | 'REMOVE_CONTENT' | 'SUSPEND_USER' | 'BAN_USER' | 'DISMISS',
  reason?: string
) {
  const results = []

  for (const queueId of queueIds) {
    try {
      const item = await prisma.$queryRaw<any[]>`
        SELECT * FROM "ModerationQueue" WHERE "id" = ${queueId}::uuid
      `

      if (!item[0]) continue

      const { reportId, contentType, contentId } = item[0]

      // Create moderation log
      await prisma.moderationLog.create({
        data: {
          reportId: reportId || undefined,
          moderatorId,
          contentType,
          contentId,
          action,
          reason,
        },
      })

      // Apply action
      if (action === 'REMOVE_CONTENT') {
        if (contentType === 'post') {
          await prisma.post.delete({ where: { id: contentId } })
        } else if (contentType === 'comment') {
          await prisma.comment.delete({ where: { id: contentId } })
        }
      } else if (action === 'SUSPEND_USER' || action === 'BAN_USER') {
        const targetUser = await getContentOwner(contentType, contentId)
        if (targetUser) {
          await prisma.user.update({
            where: { id: targetUser },
            data: {
              status: action === 'BAN_USER' ? 'BANNED' : 'SUSPENDED',
              suspendedUntil: action === 'SUSPEND_USER' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : undefined,
              suspensionReason: reason,
            },
          })

          await logAuditEvent({
            userId: moderatorId,
            action: 'moderation.action',
            entityType: 'user',
            entityId: targetUser,
            metadata: { action, reason },
          })
        }
      }

      // Resolve queue item
      await prisma.$executeRaw`
        UPDATE "ModerationQueue"
        SET "status" = 'resolved', "resolvedAt" = NOW()
        WHERE "id" = ${queueId}::uuid
      `

      // Update report status
      if (reportId) {
        await prisma.report.update({
          where: { id: reportId },
          data: {
            status: action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED',
            resolvedById: moderatorId,
            resolvedAt: new Date(),
          },
        })
      }

      results.push({ queueId, success: true })
    } catch (error) {
      results.push({ queueId, success: false, error: String(error) })
    }
  }

  return results
}

async function getContentOwner(contentType: string, contentId: string): Promise<string | null> {
  if (contentType === 'post') {
    const post = await prisma.post.findUnique({ where: { id: contentId }, select: { authorId: true } })
    return post?.authorId || null
  } else if (contentType === 'comment') {
    const comment = await prisma.comment.findUnique({ where: { id: contentId }, select: { authorId: true } })
    return comment?.authorId || null
  } else if (contentType === 'message') {
    const message = await prisma.message.findUnique({ where: { id: contentId }, select: { authorId: true } })
    return message?.authorId || null
  }
  return null
}

export async function getSLAMetrics() {
  const breached = await prisma.$queryRaw<any[]>`
    SELECT COUNT(*) as count FROM "ModerationQueue"
    WHERE "status" IN ('pending', 'in_review')
    AND "slaDeadline" < NOW()
  `

  const pending = await prisma.$queryRaw<any[]>`
    SELECT COUNT(*) as count FROM "ModerationQueue"
    WHERE "status" = 'pending'
  `

  const avgResolutionTime = await prisma.$queryRaw<any[]>`
    SELECT AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600) as hours
    FROM "ModerationQueue"
    WHERE "status" = 'resolved' AND "resolvedAt" IS NOT NULL
  `

  return {
    breached: parseInt(breached[0]?.count || '0'),
    pending: parseInt(pending[0]?.count || '0'),
    avgResolutionHours: parseFloat(avgResolutionTime[0]?.hours || '0'),
  }
}
