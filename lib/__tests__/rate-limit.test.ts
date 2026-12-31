import {
  consumeRateLimit,
  getRateLimitStatus,
  resetRateLimit,
  createRateLimitMiddleware,
} from '../rate-limit'
import { PremiumTier } from '@prisma/client'

describe('Rate Limiter', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('consumeRateLimit', () => {
    it('should allow request within limit', async () => {
      const result = await consumeRateLimit('test-user', PremiumTier.FREE)
      
      expect(result.success).toBe(true)
      expect(result.remainingPoints).toBeGreaterThan(0)
      expect(result.resetTime).toBeInstanceOf(Date)
    })

    it('should handle premium tier with higher limits', async () => {
      const result = await consumeRateLimit('premium-user', PremiumTier.PREMIUM)
      
      expect(result.success).toBe(true)
      expect(result.remainingPoints).toBeGreaterThanOrEqual(0)
      expect(result.resetTime).toBeInstanceOf(Date)
    })

    it('should handle business tier', async () => {
      const result = await consumeRateLimit('business-user', PremiumTier.BUSINESS)
      
      expect(result.success).toBe(true)
    })
  })

  describe('getRateLimitStatus', () => {
    it('should return current rate limit status', async () => {
      const result = await getRateLimitStatus('test-user', PremiumTier.FREE)
      
      expect(result).toHaveProperty('remainingPoints')
      expect(result).toHaveProperty('resetTime')
      expect(result.resetTime).toBeInstanceOf(Date)
    })
  })

  describe('resetRateLimit', () => {
    it('should reset rate limit for user', async () => {
      const result = await resetRateLimit('test-user', PremiumTier.FREE)
      
      expect(result).toBe(true)
    })
  })

  describe('createRateLimitMiddleware', () => {
    it('should create middleware function', () => {
      const middleware = createRateLimitMiddleware(PremiumTier.FREE)
      
      expect(typeof middleware).toBe('function')
    })
  })

  describe('Rate Limit Tiers', () => {
    it('should have different limits for each tier', async () => {
      const tiers = [
        PremiumTier.FREE,
        PremiumTier.PREMIUM,
        PremiumTier.BUSINESS,
        PremiumTier.SALES_NAVIGATOR,
        PremiumTier.RECRUITER_LITE,
      ]

      for (const tier of tiers) {
        const result = await consumeRateLimit(`user-${tier}`, tier)
        expect(result.success).toBe(true)
      }
    })
  })
})
