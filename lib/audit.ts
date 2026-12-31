import { prisma } from './db'

export type AuditAction =
  | 'user.login'
  | 'user.logout'
  | 'user.signup'
  | 'user.update'
  | 'user.delete'
  | 'profile.view'
  | 'profile.update'
  | 'post.create'
  | 'post.update'
  | 'post.delete'
  | 'message.send'
  | 'connection.request'
  | 'connection.accept'
  | 'job.apply'
  | 'job.create'
  | 'data.export'
  | 'data.delete_request'
  | 'moderation.action'

export interface AuditLogEntry {
  userId: string
  action: AuditAction
  entityType: string
  entityId?: string
  metadata?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}

export async function logAuditEvent(entry: AuditLogEntry) {
  try {
    await prisma.$executeRaw`
      INSERT INTO "AuditLog" ("userId", "action", "entityType", "entityId", "metadata", "ipAddress", "userAgent")
      VALUES (${entry.userId}::uuid, ${entry.action}, ${entry.entityType}, ${entry.entityId || null}::uuid, ${JSON.stringify(entry.metadata || {})}::jsonb, ${entry.ipAddress || null}, ${entry.userAgent || null})
    `
  } catch (error) {
    console.error('Failed to log audit event:', error)
  }
}

export async function getAuditLog(userId: string, limit = 100) {
  const results = await prisma.$queryRaw<any[]>`
    SELECT * FROM "AuditLog"
    WHERE "userId" = ${userId}::uuid
    ORDER BY "createdAt" DESC
    LIMIT ${limit}
  `
  return results
}

export async function getAuditLogByAction(action: AuditAction, limit = 100) {
  const results = await prisma.$queryRaw<any[]>`
    SELECT * FROM "AuditLog"
    WHERE "action" = ${action}
    ORDER BY "createdAt" DESC
    LIMIT ${limit}
  `
  return results
}
