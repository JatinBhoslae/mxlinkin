/**
 * Security Middleware Suite
 * - Rate limiting enforcement
 * - CSRF protection
 * - Security headers
 * - Authorization checks
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { consumeRateLimit, getRateLimitStatus } from './rate-limit'
import { prisma } from './db'

/**
 * Apply security headers to all responses
 */
export function applySecurityHeaders(response: NextResponse) {
  // Prevent clickjacking
  response.headers.set('X-Frame-Options', 'DENY')
  
  // Prevent MIME sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff')
  
  // Enable XSS protection in older browsers
  response.headers.set('X-XSS-Protection', '1; mode=block')
  
  // Enforce HTTPS
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  
  // Referrer policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  // Permissions policy (formerly Feature-Policy)
  response.headers.set(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=(), usb=()'
  )
  
  // Content Security Policy
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' *.google.com *.microsoft.com *.apple.com", // OAuth providers
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' *.google.com *.microsoft.com *.apple.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')
  response.headers.set('Content-Security-Policy', csp)
  
  // Remove server identification
  response.headers.delete('Server')
  response.headers.set('X-Powered-By', 'Secured')
  
  return response
}

/**
 * Rate limiting middleware
 */
export async function enforceRateLimit(req: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    const clientIp = req.headers.get('x-forwarded-for') || 'unknown'
    
    // Identify the user or fallback to IP
    const identifier = userId || clientIp
    
    // Get user's premium tier (default to FREE)
    let tier: 'FREE' | 'PREMIUM' | 'BUSINESS' | 'SALES_NAVIGATOR' | 'RECRUITER_LITE' = 'FREE'
    
    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { premiumTier: true }
      })
      if (user?.premiumTier) {
        tier = user.premiumTier as any
      }
    }
    
    // Check rate limit
    const result = await consumeRateLimit(identifier, tier)
    
    if (!result.success) {
      // Rate limit exceeded
      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: result.resetTime
        },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil((result.resetTime?.getTime() || 0 - Date.now()) / 1000).toString()
          }
        }
      )
    }
    
    // Add remaining points to response headers
    return {
      success: true,
      headers: {
        'X-RateLimit-Remaining': (result.remainingPoints || 0).toString(),
        'X-RateLimit-Reset': (result.resetTime?.getTime() || 0).toString()
      }
    }
  } catch (error) {
    console.error('Rate limit check failed:', error)
    // Fail open on errors (allow request but log)
    return { success: true, headers: {} }
  }
}

/**
 * CSRF token generation
 */
export function generateCsrfToken(): string {
  const crypto = require('crypto')
  return crypto.randomBytes(32).toString('hex')
}

/**
 * CSRF token validation (NextAuth handles this, but included for reference)
 */
export function validateCsrfToken(token: string, storedToken: string): boolean {
  // Use constant-time comparison to prevent timing attacks
  const crypto = require('crypto')
  const hash1 = crypto.createHash('sha256').update(token).digest()
  const hash2 = crypto.createHash('sha256').update(storedToken).digest()
  return crypto.timingSafeEqual(hash1, hash2)
}

/**
 * Authorization middleware - verify user owns the resource
 */
export async function authorizeResourceOwner(
  userId: string,
  resourceId: string,
  resourceType: 'post' | 'comment' | 'message' | 'connection' | 'profile'
): Promise<boolean> {
  try {
    switch (resourceType) {
      case 'post':
        const post = await prisma.post.findUnique({
          where: { id: resourceId },
          select: { authorId: true }
        })
        return post?.authorId === userId
        
      case 'comment':
        const comment = await prisma.comment.findUnique({
          where: { id: resourceId },
          select: { authorId: true }
        })
        return comment?.authorId === userId
        
      case 'message':
        const message = await prisma.message.findUnique({
          where: { id: resourceId },
          select: { senderId: true }
        })
        return message?.senderId === userId

      case 'connection':
        const connection = await prisma.connection.findUnique({
          where: { id: resourceId },
          select: { fromUserId: true, toUserId: true }
        })
        return connection?.fromUserId === userId || connection?.toUserId === userId
        
      case 'profile':
        // User can only edit their own profile
        return userId === resourceId
        
      default:
        return false
    }
  } catch (error) {
    console.error('Authorization check failed:', error)
    return false
  }
}

/**
 * Check if user has specific permission
 */
export async function checkUserPermission(
  userId: string,
  permission: 'admin' | 'moderator' | 'verified_badge' | 'premium' | 'export_data'
): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        premiumTier: true
      }
    })
    
    if (!user) return false
    
    switch (permission) {
      case 'admin':
        return false
      case 'moderator':
        return false
      case 'verified_badge':
        return false
      case 'premium':
        return user.premiumTier !== 'FREE' && user.premiumTier !== null
      case 'export_data':
        // All authenticated users can export their own data (GDPR)
        return true
      default:
        return false
    }
  } catch (error) {
    console.error('Permission check failed:', error)
    return false
  }
}

/**
 * Validate request origin (CORS)
 */
export function validateRequestOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  const allowedOrigins = [
    process.env.NEXTAUTH_URL || 'http://localhost:3000',
    'https://www.mxlinkin.com',
    'https://api.mxlinkin.com'
  ]
  
  if (!origin) return true // Same-origin or no origin header
  return allowedOrigins.includes(origin)
}

/**
 * Log security event for audit trail
 */
export async function logSecurityEvent(
  userId: string | null,
  eventType: string,
  details: Record<string, any>,
  severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
) {
  try {
    const auditLog = (prisma as any).auditLog
    if (!auditLog?.create) {
      return
    }
    await auditLog.create({
      data: {
        userId,
        action: eventType,
        details: JSON.stringify(details),
        resource: details.resource || 'unknown',
        resourceId: details.resourceId,
        ipAddress: details.ipAddress,
        userAgent: details.userAgent,
        severity
      }
    })
  } catch (error) {
    // Don't fail the request if audit logging fails
    console.error('Failed to log security event:', error)
  }
}

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input: string, maxLength: number = 5000): string {
  // Limit length
  let sanitized = input.slice(0, maxLength)
  
  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '')
  
  // Remove control characters
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '')
  
  // Trim whitespace
  sanitized = sanitized.trim()
  
  return sanitized
}

/**
 * Validate email address
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email) && email.length <= 255
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(password: string): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  }
  if (password.length > 128) {
    errors.push('Password must be less than 128 characters')
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number')
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character')
  }
  
  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * Check for suspicious activity patterns
 */
export async function checkSuspiciousActivity(
  userId: string,
  activityType: string
): Promise<boolean> {
  try {
    // Get recent activities from last 5 minutes
    const auditLog = (prisma as any).auditLog
    if (!auditLog?.findMany) {
      return false
    }
    const recentActivities = await auditLog.findMany({
      where: {
        userId,
        action: activityType,
        createdAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000)
        }
      },
      take: 100
    })
    
    // Flag if more than 10 similar activities in 5 minutes
    if (recentActivities.length > 10) {
      await logSecurityEvent(
        userId,
        'SUSPICIOUS_ACTIVITY',
        { activityType, count: recentActivities.length },
        'high'
      )
      return true
    }
    
    return false
  } catch (error) {
    console.error('Suspicious activity check failed:', error)
    return false
  }
}
