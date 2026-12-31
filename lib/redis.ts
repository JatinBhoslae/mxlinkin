import Redis from 'ioredis'
import { isRedisEnabled } from '@/lib/feature-flags'

const getRedisUrl = () => {
  if (process.env.REDIS_URL) {
    return process.env.REDIS_URL
  }

  const password = process.env.REDIS_PASSWORD
  const host = process.env.REDIS_HOST || 'localhost'
  const port = process.env.REDIS_PORT || '6379'

  if (password) {
    return `redis://:${password}@${host}:${port}`
  }

  return `redis://${host}:${port}`
}

type StoredValue = {
  value: string
  expiresAt?: number
}

const isTestEnv = process.env.NODE_ENV === 'test'
const isNextBuildPhase = process.env.NEXT_PHASE === 'phase-production-build'
const shouldUseInMemoryRedis = isTestEnv || isNextBuildPhase || !isRedisEnabled()

const createInMemoryRedis = () => {
  const store = new Map<string, StoredValue>()

  const getEntry = (key: string): StoredValue | null => {
    const entry = store.get(key)
    if (!entry) return null
    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      store.delete(key)
      return null
    }
    return entry
  }

  return {
    on: () => undefined,
    get: async (key: string) => {
      const entry = getEntry(key)
      return entry ? entry.value : null
    },
    set: async (key: string, value: string) => {
      store.set(key, { value })
      return 'OK'
    },
    setex: async (key: string, ttl: number, value: string) => {
      store.set(key, { value, expiresAt: Date.now() + ttl * 1000 })
      return 'OK'
    },
    del: async (...keys: string[]) => {
      let removed = 0
      keys.forEach(key => {
        if (store.delete(key)) removed += 1
      })
      return removed
    },
    keys: async (pattern: string) => {
      const regex = new RegExp(`^${pattern.replace(/\*/g, '.*')}$`)
      return Array.from(store.keys()).filter(key => regex.test(key))
    },
    exists: async (key: string) => (getEntry(key) ? 1 : 0),
    expire: async (key: string, ttl: number) => {
      const entry = getEntry(key)
      if (!entry) return 0
      entry.expiresAt = Date.now() + ttl * 1000
      store.set(key, entry)
      return 1
    },
    incr: async (key: string) => {
      const entry = getEntry(key)
      const current = entry ? parseInt(entry.value, 10) : 0
      const next = current + 1
      store.set(key, { value: String(next), expiresAt: entry?.expiresAt })
      return next
    },
    decr: async (key: string) => {
      const entry = getEntry(key)
      const current = entry ? parseInt(entry.value, 10) : 0
      const next = current - 1
      store.set(key, { value: String(next), expiresAt: entry?.expiresAt })
      return next
    },
    ttl: async (key: string) => {
      const entry = getEntry(key)
      if (!entry || !entry.expiresAt) return -1
      return Math.max(0, Math.floor((entry.expiresAt - Date.now()) / 1000))
    },
    multi: () => {
      // Simple multi implementation for rate-limiter compatibility
      const pipeline: any[] = []
      return {
        incr: (key: string) => {
          pipeline.push({ cmd: 'incr', key })
          return this
        },
        pexpire: (key: string, ttl: number) => {
          pipeline.push({ cmd: 'pexpire', key, ttl })
          return this
        },
        exec: async () => {
          const results = []
          for (const op of pipeline) {
            if (op.cmd === 'incr') {
              const entry = getEntry(op.key)
              const current = entry ? parseInt(entry.value, 10) : 0
              const next = current + 1
              store.set(op.key, { value: String(next), expiresAt: entry?.expiresAt })
              results.push([null, next])
            } else if (op.cmd === 'pexpire') {
              const entry = getEntry(op.key)
              if (entry) {
                entry.expiresAt = Date.now() + op.ttl
                store.set(op.key, entry)
                results.push([null, 1])
              } else {
                results.push([null, 0])
              }
            }
          }
          return results
        },
      }
    },
    // Rate limiter specific method
    rlflxIncr: async (key: string, options: any) => {
      const entry = getEntry(key)
      const current = entry ? parseInt(entry.value, 10) : 0
      const next = current + 1
      const ttl = options?.pexpire || 0
      const expiresAt = ttl > 0 ? Date.now() + ttl : entry?.expiresAt
      store.set(key, { value: String(next), expiresAt })
      // Return array format that rate-limiter-flexible expects: [currentValue, ttl]
      const remainingTtl = expiresAt ? Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)) : -1
      return [next, remainingTtl]
    },
  }
}

// Create Redis client
const redis: any = shouldUseInMemoryRedis
  ? createInMemoryRedis()
  : new Redis(getRedisUrl(), {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        const delay = Math.min(times * 50, 2000)
        return delay
      },
      reconnectOnError(err) {
        const targetError = 'READONLY'
        if (err.message.includes(targetError)) {
          // Only reconnect when the error contains "READONLY"
          return true
        }
        return false
      },
    })

if (!shouldUseInMemoryRedis) {
  redis.on('connect', () => {
    console.log('✅ Redis connected successfully')
  })

  redis.on('error', (error: Error) => {
    console.error('❌ Redis connection error:', error)
    // Don't throw in production, just log
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Redis is not available in development. Falling back to no caching.')
    }
  })

  redis.on('reconnecting', () => {
    console.log('🔄 Redis reconnecting...')
  })
}

// Cache helper functions
export const cache = {
  /**
   * Get a value from cache
   */
  async get<T = any>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error)
      return null
    }
  },

  /**
   * Set a value in cache with optional TTL (in seconds)
   */
  async set(key: string, value: any, ttl?: number): Promise<boolean> {
    try {
      const serialized = JSON.stringify(value)
      if (ttl) {
        await redis.setex(key, ttl, serialized)
      } else {
        await redis.set(key, serialized)
      }
      return true
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error)
      return false
    }
  },

  /**
   * Delete a key from cache
   */
  async del(key: string): Promise<boolean> {
    try {
      await redis.del(key)
      return true
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error)
      return false
    }
  },

  /**
   * Delete multiple keys matching a pattern
   */
  async delPattern(pattern: string): Promise<number> {
    try {
      const keys = await redis.keys(pattern)
      if (keys.length === 0) return 0
      return await redis.del(...keys)
    } catch (error) {
      console.error(`Cache delete pattern error for ${pattern}:`, error)
      return 0
    }
  },

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(key)
      return result === 1
    } catch (error) {
      console.error(`Cache exists error for key ${key}:`, error)
      return false
    }
  },

  /**
   * Set expiration for a key (in seconds)
   */
  async expire(key: string, ttl: number): Promise<boolean> {
    try {
      await redis.expire(key, ttl)
      return true
    } catch (error) {
      console.error(`Cache expire error for key ${key}:`, error)
      return false
    }
  },

  /**
   * Increment a counter
   */
  async incr(key: string): Promise<number> {
    try {
      return await redis.incr(key)
    } catch (error) {
      console.error(`Cache incr error for key ${key}:`, error)
      return 0
    }
  },

  /**
   * Decrement a counter
   */
  async decr(key: string): Promise<number> {
    try {
      return await redis.decr(key)
    } catch (error) {
      console.error(`Cache decr error for key ${key}:`, error)
      return 0
    }
  },

  /**
   * Get remaining TTL for a key
   */
  async ttl(key: string): Promise<number> {
    try {
      return await redis.ttl(key)
    } catch (error) {
      console.error(`Cache TTL error for key ${key}:`, error)
      return -1
    }
  }
}

// Cache key generators
export const cacheKeys = {
  // User caching
  user: (userId: string) => `user:${userId}`,
  userProfile: (userId: string) => `user:${userId}:profile`,
  userConnections: (userId: string) => `user:${userId}:connections`,
  
  // Feed caching
  userFeed: (userId: string, page: number = 1) => `feed:${userId}:${page}`,
  trendingFeed: (timeframe: string = '24H') => `feed:trending:${timeframe}`,
  
  // Trending analytics
  trendingMetrics: (timeframe: string) => `trending:metrics:${timeframe}`,
  trendingHashtags: (limit: number = 10) => `trending:hashtags:${limit}`,
  trendingTopics: (category?: string) => category ? `trending:topics:${category}` : 'trending:topics:all',
  trendingInfluencers: (tier?: string) => tier ? `trending:influencers:${tier}` : 'trending:influencers:all',
  trendingPredictions: () => 'trending:predictions',
  trendingAlerts: (userId: string) => `trending:alerts:${userId}`,
  
  // Job caching
  job: (jobId: string) => `job:${jobId}`,
  jobSearch: (query: string, page: number = 1) => `jobs:search:${query}:${page}`,
  jobRecommendations: (userId: string) => `jobs:recommendations:${userId}`,
  
  // Company caching
  company: (companyId: string) => `company:${companyId}`,
  companyJobs: (companyId: string) => `company:${companyId}:jobs`,
  
  // Messaging
  conversation: (conversationId: string) => `conversation:${conversationId}`,
  unreadCount: (userId: string) => `unread:${userId}`,
  
  // Learning
  course: (courseId: string) => `course:${courseId}`,
  userCourses: (userId: string) => `user:${userId}:courses`,
  
  // Premium
  premiumFeatures: (tier: string) => `premium:features:${tier}`,
  inmailCredits: (userId: string) => `inmail:credits:${userId}`,
  
  // Analytics
  profileViews: (userId: string, timeframe: string = '30d') => `analytics:views:${userId}:${timeframe}`,
  postAnalytics: (postId: string) => `analytics:post:${postId}`,
  
  // Rate limiting
  rateLimit: (identifier: string, endpoint: string) => `ratelimit:${identifier}:${endpoint}`,
  
  // Sessions
  session: (sessionId: string) => `session:${sessionId}`,
  
  // Search
  searchResults: (query: string, type: string = 'all') => `search:${type}:${query}`,
}

// Cache TTL constants (in seconds)
export const cacheTTL = {
  // Very short (1-5 minutes)
  veryShort: 60,           // 1 minute
  short: 300,              // 5 minutes
  
  // Medium (10-30 minutes)
  medium: 600,             // 10 minutes
  mediumLong: 1800,        // 30 minutes
  
  // Long (1-6 hours)
  long: 3600,              // 1 hour
  veryLong: 21600,         // 6 hours
  
  // Very long (12-24 hours)
  day: 86400,              // 24 hours
  halfDay: 43200,          // 12 hours
  
  // Specific use cases
  trending: 300,           // 5 minutes for trending data
  feed: 180,               // 3 minutes for feed
  profile: 600,            // 10 minutes for profiles
  job: 900,                // 15 minutes for jobs
  search: 300,             // 5 minutes for search results
  rateLimit: 60,           // 1 minute for rate limiting
  session: 1800,           // 30 minutes for session cache
}

export default redis
