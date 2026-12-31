import { RateLimiterRedis, RateLimiterMemory } from 'rate-limiter-flexible'
import redis from './redis'
import type { PremiumTier } from '@prisma/client'

// Define rate limit configurations for different tiers
const rateLimitConfigs = {
  FREE: {
    points: parseInt(process.env.RATE_LIMIT_FREE || '60'), // requests
    duration: 60, // per 60 seconds
  },
  PREMIUM: {
    points: parseInt(process.env.RATE_LIMIT_PREMIUM || '300'),
    duration: 60,
  },
  BUSINESS: {
    points: parseInt(process.env.RATE_LIMIT_BUSINESS || '600'),
    duration: 60,
  },
  SALES_NAVIGATOR: {
    points: parseInt(process.env.RATE_LIMIT_SALES_NAV || '1000'),
    duration: 60,
  },
  RECRUITER_LITE: {
    points: parseInt(process.env.RATE_LIMIT_SALES_NAV || '1000'),
    duration: 60,
  },
}

// Create rate limiters for each tier
const createRateLimiter = (tier: PremiumTier) => {
  const config = rateLimitConfigs[tier]

  // Try to use Redis limiter, fallback to memory if Redis unavailable
  try {
    return new RateLimiterRedis({
      storeClient: redis,
      keyPrefix: `ratelimit:${tier}`,
      points: config.points,
      duration: config.duration,
    })
  } catch (error) {
    console.warn(`Redis rate limiter unavailable for ${tier}, using memory fallback`)
    return new RateLimiterMemory({
      keyPrefix: `ratelimit:${tier}`,
      points: config.points,
      duration: config.duration,
    })
  }
}

// Initialize rate limiters
const rateLimiters = {
  FREE: createRateLimiter('FREE'),
  PREMIUM: createRateLimiter('PREMIUM'),
  BUSINESS: createRateLimiter('BUSINESS'),
  SALES_NAVIGATOR: createRateLimiter('SALES_NAVIGATOR'),
  RECRUITER_LITE: createRateLimiter('RECRUITER_LITE'),
}

/**
 * Consume rate limit for a user
 * @param identifier - User ID or IP address
 * @param tier - Premium tier (defaults to FREE)
 * @returns Promise that resolves if allowed, rejects if rate limited
 */
export async function consumeRateLimit(
  identifier: string,
  tier: PremiumTier = 'FREE'
): Promise<{ success: boolean; remainingPoints?: number; resetTime?: Date }> {
  try {
    const rateLimiter = rateLimiters[tier]
    const result = await rateLimiter.consume(identifier, 1)

    return {
      success: true,
      remainingPoints: result.remainingPoints,
      resetTime: new Date(Date.now() + result.msBeforeNext),
    }
  } catch (error: any) {
    if (error.msBeforeNext) {
      return {
        success: false,
        remainingPoints: 0,
        resetTime: new Date(Date.now() + error.msBeforeNext),
      }
    }
    throw error
  }
}

/**
 * Get current rate limit status
 */
export async function getRateLimitStatus(
  identifier: string,
  tier: PremiumTier = 'FREE'
): Promise<{
  remainingPoints: number
  totalPoints: number
  resetTime: Date
}> {
  try {
    const rateLimiter = rateLimiters[tier]
    const res = await rateLimiter.get(identifier)
    const config = rateLimitConfigs[tier]

    if (!res) {
      return {
        remainingPoints: config.points,
        totalPoints: config.points,
        resetTime: new Date(Date.now() + config.duration * 1000),
      }
    }

    return {
      remainingPoints: res.remainingPoints,
      totalPoints: config.points,
      resetTime: new Date(Date.now() + res.msBeforeNext),
    }
  } catch (error) {
    const config = rateLimitConfigs[tier]
    return {
      remainingPoints: config.points,
      totalPoints: config.points,
      resetTime: new Date(Date.now() + config.duration * 1000),
    }
  }
}

/**
 * Reset rate limit for a specific identifier
 */
export async function resetRateLimit(
  identifier: string,
  tier: PremiumTier = 'FREE'
): Promise<boolean> {
  try {
    const rateLimiter = rateLimiters[tier]
    await rateLimiter.delete(identifier)
    return true
  } catch (error) {
    return false
  }
}

/**
 * Middleware function for API routes
 */
export function createRateLimitMiddleware(tier?: PremiumTier) {
  return async (request: Request, identifier: string, userTier?: PremiumTier) => {
    const effectiveTier = userTier || tier || 'FREE'
    
    try {
      const result = await consumeRateLimit(identifier, effectiveTier)
      
      if (!result.success) {
        const headers = new Headers()
        headers.set('X-RateLimit-Limit', rateLimitConfigs[effectiveTier].points.toString())
        headers.set('X-RateLimit-Remaining', '0')
        headers.set('X-RateLimit-Reset', result.resetTime!.toISOString())
        headers.set('Retry-After', Math.ceil((result.resetTime!.getTime() - Date.now()) / 1000).toString())

        return {
          allowed: false,
          headers,
          error: 'Rate limit exceeded',
          resetTime: result.resetTime,
        }
      }

      const headers = new Headers()
      headers.set('X-RateLimit-Limit', rateLimitConfigs[effectiveTier].points.toString())
      headers.set('X-RateLimit-Remaining', result.remainingPoints!.toString())
      headers.set('X-RateLimit-Reset', result.resetTime!.toISOString())

      return {
        allowed: true,
        headers,
      }
    } catch (error) {
      console.error('Rate limit error:', error)
      // On error, allow the request but log it
      return {
        allowed: true,
        headers: new Headers(),
      }
    }
  }
}

/**
 * Get user identifier from request (user ID or IP address)
 */
export function getIdentifier(request: Request, userId?: string): string {
  if (userId) return userId

  // Try to get IP from various headers
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIp) {
    return realIp
  }

  // Fallback to a default if no IP found
  return 'unknown'
}

export default rateLimiters
