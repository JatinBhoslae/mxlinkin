/**
 * Security & Production Hardening Utilities
 * - Input sanitization
 * - Rate limiting
 * - CORS configuration
 * - Security headers
 * - Environment validation
 */

import { z } from 'zod'

// Sanitize HTML/XSS prevention
export function sanitizeHtml(input: string): string {
  const div = typeof document !== 'undefined' ? document.createElement('div') : null
  if (div) {
    div.textContent = input
    return div.innerHTML
  }
  // Server-side fallback
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

// Input validation schemas
export const userInputSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8).max(128)
})

export const discussionInputSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(10).max(5000),
  courseId: z.string().uuid()
})

export const reviewInputSchema = z.object({
  rating: z.number().min(1).max(5),
  title: z.string().min(5).max(200),
  content: z.string().min(10).max(2000),
  companyId: z.string().uuid()
})

// Rate limiting helper
export class RateLimiter {
  private attempts: Map<string, { count: number; resetTime: number }> = new Map()
  private readonly maxAttempts: number
  private readonly windowMs: number

  constructor(maxAttempts: number = 10, windowMs: number = 60000) {
    this.maxAttempts = maxAttempts
    this.windowMs = windowMs
  }

  isAllowed(key: string): boolean {
    const now = Date.now()
    const entry = this.attempts.get(key)

    if (!entry || now > entry.resetTime) {
      // First request or window expired
      this.attempts.set(key, { count: 1, resetTime: now + this.windowMs })
      return true
    }

    if (entry.count < this.maxAttempts) {
      entry.count++
      return true
    }

    return false
  }

  getRemainingTime(key: string): number {
    const entry = this.attempts.get(key)
    if (!entry) return 0
    return Math.max(0, entry.resetTime - Date.now())
  }

  reset(key: string): void {
    this.attempts.delete(key)
  }
}

// CORS configuration
export const corsConfig = {
  allowedOrigins: [
    process.env.NEXTAUTH_URL || 'http://localhost:3000',
    'https://yourdomain.com'
  ],
  allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400 // 24 hours
}

// Security headers
export const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
}

// Environment validation
export const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url(),
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32),
  JWT_SECRET: z.string().min(32),
  API_RATE_LIMIT: z.coerce.number().default(100),
  SESSION_TIMEOUT: z.coerce.number().default(3600)
})

export type Environment = z.infer<typeof environmentSchema>

export function validateEnvironment(): Environment {
  try {
    return environmentSchema.parse(process.env)
  } catch (error: any) {
    if (error?.issues) {
      const missing = error.issues.map((e: any) => e.path.join('.')).join(', ')
      throw new Error(`Missing or invalid environment variables: ${missing}`)
    }
    throw error
  }
}

// Password validation
export const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[!@#$%^&*]/, 'Password must contain at least one special character')

// JWT validation helper using jsonwebtoken
import jwt, { JwtPayload } from 'jsonwebtoken'

export function validateJwt(token: string, secret: string): boolean {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false

    // Verify token with explicit algorithm restriction and expiration check
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256', 'HS384', 'HS512']
    }) as JwtPayload

    // Ensure token has required claims
    if (!decoded || !decoded.userId) return false

    return true
  } catch {
    return false
  }
}

// SQL injection prevention - parameterized queries
export function prepareSqlQuery(
  query: string,
  params: any[]
): { query: string; params: any[] } {
  // Use placeholders instead of string concatenation
  // This is handled by Prisma automatically
  return { query, params }
}

// Request validation middleware type
export type ValidationMiddleware = (data: any) => Promise<any>

export function createValidator<T>(schema: z.ZodSchema<T>): ValidationMiddleware {
  return async (data: any) => {
    return schema.parseAsync(data)
  }
}
