import { prisma } from './db'
import { logAuditEvent } from './audit'

export async function requestDataExport(userId: string) {
  await logAuditEvent({
    userId,
    action: 'data.export',
    entityType: 'user',
    entityId: userId,
  })

  // Gather all user data
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        include: {
          experiences: true,
          educations: true,
          skills: {
            include: {
              endorsements: true,
            },
          },
        },
      },
      posts: {
        include: {
          comments: true,
          reactions: true,
          media: true,
        },
      },
      connections: true,
      connectionsTo: true,
      messages: true,
      notifications: true,
      jobApplications: true,
      courseEnrollments: {
        include: {
          course: true,
          progress: true,
        },
      },
      savedLeads: true,
      groupMemberships: true,
    },
  })

  return user
}

export async function requestAccountDeletion(userId: string, scheduleDays = 30) {
  const scheduledFor = new Date()
  scheduledFor.setDate(scheduledFor.getDate() + scheduleDays)

  await logAuditEvent({
    userId,
    action: 'data.delete_request',
    entityType: 'user',
    entityId: userId,
    metadata: { scheduledFor: scheduledFor.toISOString() },
  })

  await prisma.$executeRaw`
    INSERT INTO "DeletionRequest" ("userId", "scheduledFor", "status")
    VALUES (${userId}::uuid, ${scheduledFor}, 'pending')
  `

  return { scheduledFor }
}

export async function cancelAccountDeletion(userId: string) {
  await prisma.$executeRaw`
    UPDATE "DeletionRequest"
    SET "status" = 'cancelled'
    WHERE "userId" = ${userId}::uuid AND "status" = 'pending'
  `
}

export async function processScheduledDeletions() {
  const now = new Date()
  
  const pendingDeletions = await prisma.$queryRaw<any[]>`
    SELECT * FROM "DeletionRequest"
    WHERE "status" = 'pending'
    AND "scheduledFor" <= ${now}
  `

  for (const deletion of pendingDeletions) {
    try {
      // Delete user and all cascading data
      await prisma.user.delete({
        where: { id: deletion.userId },
      })

      // Mark deletion as complete
      await prisma.$executeRaw`
        UPDATE "DeletionRequest"
        SET "status" = 'completed', "completedAt" = ${now}
        WHERE "id" = ${deletion.id}::uuid
      `
    } catch (error) {
      console.error(`Failed to delete user ${deletion.userId}:`, error)
      
      await prisma.$executeRaw`
        UPDATE "DeletionRequest"
        SET "status" = 'failed', "metadata" = jsonb_set(COALESCE("metadata", '{}'::jsonb), '{error}', ${JSON.stringify(String(error))}::jsonb)
        WHERE "id" = ${deletion.id}::uuid
      `
    }
  }
}

export async function applyDataRetention() {
  // Get retention policies
  const policies = await prisma.$queryRaw<any[]>`
    SELECT * FROM "DataRetentionPolicy"
  `

  for (const policy of policies) {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - policy.retentionDays)

    // Example: Delete old audit logs
    if (policy.entityType === 'audit_log') {
      await prisma.$executeRaw`
        DELETE FROM "AuditLog"
        WHERE "createdAt" < ${cutoffDate}
      `
    }

    // Example: Delete old notifications
    if (policy.entityType === 'notification') {
      await prisma.notification.deleteMany({
        where: {
          createdAt: { lt: cutoffDate },
          read: true,
        },
      })
    }
  }
}
