/**
 * Database Security Layer
 * - Query parameterization (Prisma handles this)
 * - Row-level security helpers
 * - Data encryption
 * - Audit logging
 */

import { prisma } from './db'
import { Prisma } from '@prisma/client'

/**
 * Encrypt sensitive data before storing (e.g., SSN, payment info)
 */
export function encryptSensitiveData(data: string): string {
  if (!process.env.ENCRYPTION_KEY) {
    console.warn('ENCRYPTION_KEY not set - storing data unencrypted')
    return data
  }
  
  const crypto = require('crypto')
  const algorithm = 'aes-256-gcm'
  const key = Buffer.from(process.env.ENCRYPTION_KEY.slice(0, 32))
  const iv = crypto.randomBytes(16)
  
  const cipher = crypto.createCipheriv(algorithm, key, iv)
  let encrypted = cipher.update(data, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag()
  
  // Return iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

/**
 * Decrypt sensitive data
 */
export function decryptSensitiveData(encryptedData: string): string {
  if (!process.env.ENCRYPTION_KEY) {
    console.warn('ENCRYPTION_KEY not set - returning data as-is')
    return encryptedData
  }
  
  try {
    const crypto = require('crypto')
    const algorithm = 'aes-256-gcm'
    const key = Buffer.from(process.env.ENCRYPTION_KEY.slice(0, 32))
    
    const [ivHex, authTagHex, encrypted] = encryptedData.split(':')
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv)
    decipher.setAuthTag(authTag)
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (error) {
    console.error('Decryption failed:', error)
    throw new Error('Failed to decrypt data')
  }
}

/**
 * Hash sensitive data for comparison (one-way, e.g., for tokens)
 */
export function hashData(data: string): string {
  const crypto = require('crypto')
  return crypto
    .createHash('sha256')
    .update(data)
    .digest('hex')
}

/**
 * Mask sensitive data for display (e.g., email, phone, credit card)
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`
  }
  return `${local.slice(0, 2)}***@${domain}`
}

export function maskPhone(phone: string): string {
  if (phone.length <= 4) return '****'
  return `****${phone.slice(-4)}`
}

export function maskCreditCard(cardNumber: string): string {
  if (cardNumber.length <= 4) return '****'
  return `****-****-****-${cardNumber.slice(-4)}`
}

/**
 * Row-level security: Filter results by user access
 * Prevents users from accessing data they shouldn't see
 */
export function createUserFilter(userId: string) {
  return {
    OR: [
      { userId: userId }, // User owns the record
      { visibility: 'PUBLIC' }, // Public records
      {
        // User is connected to the owner
        user: {
          connections: {
            some: {
              OR: [
                { userId: userId, status: 'ACCEPTED' },
                { connectedUserId: userId, status: 'ACCEPTED' }
              ]
            }
          }
        }
      }
    ]
  }
}

/**
 * Soft delete: Mark as deleted instead of actually deleting
 */
export async function softDelete<T extends { deletedAt?: Date | null }>(
  model: any,
  id: string
): Promise<T> {
  return model.update({
    where: { id },
    data: { deletedAt: new Date() }
  })
}

/**
 * Include soft delete filter in queries
 */
export function excludeDeleted() {
  return {
    deletedAt: null
  }
}

/**
 * Audit trail: Log all data modifications
 */
export async function createAuditLog(
  userId: string | null,
  action: string,
  resource: string,
  resourceId: string | null,
  details?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string
) {
  try {
    const auditLog = (prisma as any).auditLog
    if (!auditLog?.create) {
      return
    }
    await auditLog.create({
      data: {
        userId,
        action,
        resource,
        resourceId,
        details: details ? JSON.stringify(details) : null,
        ipAddress,
        userAgent
      }
    })
  } catch (error) {
    // Don't fail the main operation if audit logging fails
    console.error('Failed to create audit log:', error)
  }
}

/**
 * Secure query wrapper with automatic auditing
 */
export async function secureQuery<T>(
  operation: () => Promise<T>,
  auditInfo: {
    userId: string | null
    action: string
    resource: string
    resourceId?: string | null
    ipAddress?: string
    userAgent?: string
  }
): Promise<T> {
  const startTime = Date.now()
  
  try {
    const result = await operation()
    
    // Log successful operation
    await createAuditLog(
      auditInfo.userId,
      auditInfo.action,
      auditInfo.resource,
      auditInfo.resourceId || null,
      { duration: Date.now() - startTime, status: 'success' },
      auditInfo.ipAddress,
      auditInfo.userAgent
    )
    
    return result
  } catch (error) {
    // Log failed operation
    await createAuditLog(
      auditInfo.userId,
      auditInfo.action,
      auditInfo.resource,
      auditInfo.resourceId || null,
      {
        duration: Date.now() - startTime,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      auditInfo.ipAddress,
      auditInfo.userAgent
    )
    
    throw error
  }
}

/**
 * Prevent mass assignment vulnerabilities
 * Only allow specified fields to be updated
 */
export function sanitizeUpdateData<T extends Record<string, any>>(
  data: T,
  allowedFields: (keyof T)[]
): Partial<T> {
  const sanitized: Partial<T> = {}
  
  for (const field of allowedFields) {
    if (field in data) {
      sanitized[field] = data[field]
    }
  }
  
  return sanitized
}

/**
 * Check if user has permission to access resource
 */
export async function checkResourcePermission(
  userId: string,
  resourceType: 'post' | 'profile' | 'message' | 'connection',
  resourceId: string
): Promise<boolean> {
  try {
    switch (resourceType) {
      case 'post':
        const post = await prisma.post.findUnique({
          where: { id: resourceId },
          select: {
            authorId: true,
            visibility: true
          }
        })
        
        if (!post) return false
        if (post.authorId === userId) return true
        if (post.visibility === 'PUBLIC') return true
        if (post.visibility === 'CONNECTIONS') {
          const connectionCount = await prisma.connection.count({
            where: {
              status: 'ACCEPTED',
              OR: [
                { fromUserId: post.authorId, toUserId: userId },
                { fromUserId: userId, toUserId: post.authorId }
              ]
            }
          })
          return connectionCount > 0
        }
        return false
      
      case 'profile':
        // Profiles are generally public, but you might have private profiles
        const profile = await prisma.user.findUnique({
          where: { id: resourceId },
          select: { id: true }
        })
        return !!profile
      
      case 'message':
        const message = await prisma.message.findUnique({
          where: { id: resourceId },
          select: { senderId: true, authorId: true }
        })
        return message?.senderId === userId || message?.authorId === userId
      
      case 'connection':
        const connection = await prisma.connection.findUnique({
          where: { id: resourceId },
          select: { fromUserId: true, toUserId: true }
        })
        return connection?.fromUserId === userId || connection?.toUserId === userId
      
      default:
        return false
    }
  } catch (error) {
    console.error('Permission check failed:', error)
    return false
  }
}

/**
 * Prevent timing attacks in comparisons
 */
export function timingSafeEqual(a: string, b: string): boolean {
  const crypto = require('crypto')
  
  if (a.length !== b.length) {
    // Still do a comparison to prevent timing leaks
    crypto.timingSafeEqual(Buffer.from(a), Buffer.from(a))
    return false
  }
  
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

/**
 * Generate secure random identifier
 */
export function generateSecureId(): string {
  const crypto = require('crypto')
  return crypto.randomBytes(16).toString('hex')
}

/**
 * Batch operations with security checks
 */
export async function secureBatchOperation<T>(
  userId: string,
  items: T[],
  operation: (item: T) => Promise<any>,
  maxBatchSize: number = 100
): Promise<{ success: number; failed: number; errors: Error[] }> {
  if (items.length > maxBatchSize) {
    throw new Error(`Batch size ${items.length} exceeds maximum ${maxBatchSize}`)
  }
  
  let success = 0
  let failed = 0
  const errors: Error[] = []
  
  for (const item of items) {
    try {
      await operation(item)
      success++
    } catch (error) {
      failed++
      errors.push(error as Error)
    }
  }
  
  await createAuditLog(
    userId,
    'BATCH_OPERATION',
    'multiple',
    null,
    { total: items.length, success, failed }
  )
  
  return { success, failed, errors }
}

/**
 * Data export with privacy protections (GDPR compliance)
 */
export async function exportUserData(userId: string): Promise<{
  user: any
  posts: any[]
  comments: any[]
  messages: any[]
  connections: any[]
}> {
  await createAuditLog(
    userId,
    'DATA_EXPORT',
    'user',
    userId,
    { requestedAt: new Date() }
  )
  
  const [user, posts, comments, messages, connections] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        profile: {
          select: {
            bio: true,
            headline: true,
            location: true
          }
        },
        createdAt: true,
        updatedAt: true
      }
    }),
    
    prisma.post.findMany({
      where: { authorId: userId },
      select: {
        id: true,
        content: true,
        createdAt: true,
        _count: { select: { reactions: true, comments: true } }
      }
    }),
    
    prisma.comment.findMany({
      where: { authorId: userId },
      select: {
        id: true,
        content: true,
        createdAt: true
      }
    }),
    
    prisma.message.findMany({
      where: { senderId: userId },
      select: {
        id: true,
        content: true,
        createdAt: true
      }
    }),
    
    prisma.connection.findMany({
      where: {
        OR: [
          { fromUserId: userId },
          { toUserId: userId }
        ],
        status: 'ACCEPTED'
      },
      select: {
        fromUser: { select: { name: true, email: true } },
        toUser: { select: { name: true, email: true } },
        createdAt: true
      }
    })
  ])
  
  return {
    user,
    posts,
    comments,
    messages,
    connections
  }
}

/**
 * Anonymize user data (for deleted accounts, GDPR right to be forgotten)
 */
export async function anonymizeUserData(userId: string): Promise<void> {
  await createAuditLog(
    userId,
    'DATA_ANONYMIZATION',
    'user',
    userId,
    { anonymizedAt: new Date() }
  )
  
  // Update user record
  await prisma.user.update({
    where: { id: userId },
    data: {
      email: `deleted_${userId}@anonymized.local`,
      name: 'Deleted User',
      image: null,
      passwordHash: null,
      phoneNumber: null,
      status: 'SUSPENDED'
    }
  })

  await prisma.profile.updateMany({
    where: { userId },
    data: {
      headline: null,
      bio: null,
      about: null,
      location: null,
      customUrl: null,
      photoUrl: null,
      avatarKey: null,
      bannerKey: null
    }
  })
  
  // Optionally delete or anonymize related data
  // Posts, comments can remain with "Deleted User" attribution
}
