import { cache, cacheKeys, cacheTTL } from "@/lib/redis";
import { prisma } from "@/lib/prisma";
import { isRedisEnabled } from "@/lib/feature-flags";

/**
 * Advanced caching strategies for MXLinkin
 * Uses Redis for distributed caching with automatic invalidation
 * Redis is optional and disabled by default - set FEATURE_REDIS_ENABLED=true to enable
 */

// ============================================
// PROFILE CACHING
// ============================================

export async function getCachedUserProfile(userId: string) {
  if (!isRedisEnabled()) return null;
  const key = cacheKeys.userProfile(userId);
  return cache.get(key);
}

export async function setCachedUserProfile(userId: string, profile: any) {
  if (!isRedisEnabled()) return false;
  const key = cacheKeys.userProfile(userId);
  return cache.set(key, profile, cacheTTL.profile);
}

export async function invalidateUserProfile(userId: string) {
  if (!isRedisEnabled()) return false;
  const key = cacheKeys.userProfile(userId);
  return cache.del(key);
}

// ============================================
// FEED CACHING
// ============================================

export async function getCachedFeed(userId: string, page = 1) {
  const key = cacheKeys.userFeed(userId, page);
  return cache.get(key);
}

export async function setCachedFeed(userId: string, page = 1, posts: any) {
  const key = cacheKeys.userFeed(userId, page);
  return cache.set(key, posts, cacheTTL.feed);
}

export async function invalidateUserFeed(userId: string) {
  // Invalidate all pages of user's feed (up to page 10)
  for (let i = 1; i <= 10; i++) {
    const key = cacheKeys.userFeed(userId, i);
    await cache.del(key);
  }
}

// ============================================
// TRENDING CONTENT CACHING
// ============================================

export async function getCachedTrending(timeframe = "24H") {
  const key = cacheKeys.trendingFeed(timeframe);
  return cache.get(key);
}

export async function setCachedTrending(timeframe = "24H", data: any) {
  const key = cacheKeys.trendingFeed(timeframe);
  return cache.set(key, data, cacheTTL.trending);
}

export async function invalidateTrending() {
  const timeframes = ["1H", "24H", "7D", "30D"];
  for (const timeframe of timeframes) {
    const key = cacheKeys.trendingFeed(timeframe);
    await cache.del(key);
  }
}

// ============================================
// SEARCH CACHING
// ============================================

export async function getCachedSearch(query: string, type = "all") {
  const key = cacheKeys.searchResults(query, type);
  return cache.get(key);
}

export async function setCachedSearch(query: string, type = "all", results: any) {
  const key = cacheKeys.searchResults(query, type);
  return cache.set(key, results, cacheTTL.search);
}

// ============================================
// CONNECTIONS CACHING
// ============================================

export async function getCachedConnections(userId: string) {
  const key = cacheKeys.userConnections(userId);
  return cache.get(key);
}

export async function setCachedConnections(userId: string, connections: any) {
  const key = cacheKeys.userConnections(userId);
  return cache.set(key, connections, cacheTTL.medium);
}

export async function invalidateConnections(userId: string) {
  const key = cacheKeys.userConnections(userId);
  return cache.del(key);
}

// ============================================
// JOBS CACHING
// ============================================

export async function getCachedJobSearch(query: string, page = 1) {
  const key = cacheKeys.jobSearch(query, page);
  return cache.get(key);
}

export async function setCachedJobSearch(query: string, page = 1, jobs: any) {
  const key = cacheKeys.jobSearch(query, page);
  return cache.set(key, jobs, cacheTTL.job);
}

export async function getCachedJobRecommendations(userId: string) {
  const key = cacheKeys.jobRecommendations(userId);
  return cache.get(key);
}

export async function setCachedJobRecommendations(userId: string, jobs: any) {
  const key = cacheKeys.jobRecommendations(userId);
  return cache.set(key, jobs, cacheTTL.job);
}

// ============================================
// COMPANY CACHING
// ============================================

export async function getCachedCompany(companyId: string) {
  const key = cacheKeys.company(companyId);
  return cache.get(key);
}

export async function setCachedCompany(companyId: string, company: any) {
  const key = cacheKeys.company(companyId);
  return cache.set(key, company, cacheTTL.long);
}

export async function getCachedCompanyJobs(companyId: string) {
  const key = cacheKeys.companyJobs(companyId);
  return cache.get(key);
}

export async function setCachedCompanyJobs(companyId: string, jobs: any) {
  const key = cacheKeys.companyJobs(companyId);
  return cache.set(key, jobs, cacheTTL.medium);
}

// ============================================
// ANALYTICS CACHING
// ============================================

export async function getCachedProfileViews(userId: string, timeframe = "30d") {
  const key = cacheKeys.profileViews(userId, timeframe);
  return cache.get(key);
}

export async function setCachedProfileViews(userId: string, views: any, timeframe = "30d") {
  const key = cacheKeys.profileViews(userId, timeframe);
  return cache.set(key, views, cacheTTL.long);
}

export async function getCachedPostAnalytics(postId: string) {
  const key = cacheKeys.postAnalytics(postId);
  return cache.get(key);
}

export async function setCachedPostAnalytics(postId: string, analytics: any) {
  const key = cacheKeys.postAnalytics(postId);
  return cache.set(key, analytics, cacheTTL.long);
}

// ============================================
// CACHE WARMING & INVALIDATION
// ============================================

/**
 * Pre-warm cache for frequently accessed data
 */
export async function warmProfileCache(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (user) {
      await setCachedUserProfile(userId, user);
      console.log(`✅ Warmed profile cache for user ${userId}`);
    }
  } catch (error) {
    console.error(`Error warming profile cache for ${userId}:`, error);
  }
}

/**
 * Invalidate cache when post is created
 */
export async function invalidatePostCreation(authorId: string) {
  await invalidateUserFeed(authorId);
  await invalidateTrending();
}

/**
 * Invalidate cache when profile is updated
 */
export async function invalidateProfileUpdate(userId: string) {
  await invalidateUserProfile(userId);
}

/**
 * Invalidate cache when connection is made
 */
export async function invalidateConnectionChange(userId1: string, userId2: string) {
  await invalidateConnections(userId1);
  await invalidateConnections(userId2);
  await invalidateUserFeed(userId1);
  await invalidateUserFeed(userId2);
}
