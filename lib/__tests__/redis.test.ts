import { cache, cacheKeys, cacheTTL } from '../redis'

// Since we're mocking Redis in jest.setup, these tests verify the mock behavior
describe('Redis Cache', () => {
  beforeEach(async () => {
    await cache.delPattern('*')
  })

  describe('cache.get', () => {
    it('should return null for non-existent keys', async () => {
      const result = await cache.get('non-existent-key')
      expect(result).toBeNull()
    })

    it('should return parsed JSON for existing keys', async () => {
      const testData = { id: '123', name: 'Test' }
      await cache.set('test-key', testData)
      const result = await cache.get('test-key')
      expect(result).toEqual(testData)
    })
  })

  describe('cache.set', () => {
    it('should set a value with TTL', async () => {
      const result = await cache.set('test-key', { data: 'test' }, 300)
      expect(result).toBe(true)
    })

    it('should set a value without TTL', async () => {
      const result = await cache.set('test-key', 'simple-value')
      expect(result).toBe(true)
    })
  })

  describe('cache.del', () => {
    it('should delete a single key', async () => {
      await cache.set('test-key', 'value')
      await cache.del('test-key')
      const result = await cache.get('test-key')
      expect(result).toBeNull()
    })
  })

  describe('cache.delPattern', () => {
    it('should delete keys matching pattern', async () => {
      await cache.set('user:1', 'a')
      await cache.set('user:2', 'b')
      await cache.delPattern('user:*')
      const remaining = await cache.get('user:1')
      expect(remaining).toBeNull()
    })
  })

  describe('cacheKeys', () => {
    it('should generate user profile key', () => {
      const key = cacheKeys.userProfile('user-123')
      expect(key).toBe('user:user-123:profile')
    })

    it('should generate user feed key', () => {
      const key = cacheKeys.userFeed('user-123')
      expect(key).toBe('feed:user-123:1')
    })
  })

  describe('cacheTTL', () => {
    it('should have correct TTL values', () => {
      expect(cacheTTL.short).toBe(300)
      expect(cacheTTL.medium).toBe(600)
      expect(cacheTTL.long).toBe(3600)
    })
  })

  describe('cache.exists', () => {
    it('should return 0 for non-existent key', async () => {
      const result = await cache.exists('non-existent')
      expect(result).toBe(false)
    })

    it('should return 1 for existing key', async () => {
      await cache.set('existing-key', 'value')
      const result = await cache.exists('existing-key')
      expect(result).toBe(true)
    })
  })

  describe('cache.expire', () => {
    it('should set expiration on key', async () => {
      await cache.set('test-key', 'value')
      await cache.expire('test-key', 600)
      const ttl = await cache.ttl('test-key')
      expect(ttl).toBeGreaterThan(0)
    })
  })

  describe('cache.incr', () => {
    it('should increment a counter', async () => {
      const result = await cache.incr('counter')
      expect(result).toBe(1) // First increment starts at 0, becomes 1
    })
  })

  describe('cache.decr', () => {
    it('should decrement a counter', async () => {
      await cache.set('counter', 2)
      const result = await cache.decr('counter')
      expect(result).toBe(1)
    })
  })
})
