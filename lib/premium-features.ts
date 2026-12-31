/**
 * Premium Feature Gates
 * - Feature access control based on user tier
 * - Usage limits for different tiers
 * - Premium feature checks
 */

import { prisma } from './db'
import type { PremiumTier } from '@prisma/client'

export interface FeatureLimits {
  searchResults: number
  profileViews: number
  inMailCredits: number
  jobApplications: number
  savedSearches: number
  advancedFilters: boolean
  analyticsAccess: boolean
  prioritySupport: boolean
  customUrl: boolean
  profileBadge: boolean
}

/**
 * Feature limits by tier
 */
const TIER_LIMITS: Record<PremiumTier, FeatureLimits> = {
  FREE: {
    searchResults: 20,
    profileViews: 5,
    inMailCredits: 0,
    jobApplications: 10,
    savedSearches: 0,
    advancedFilters: false,
    analyticsAccess: false,
    prioritySupport: false,
    customUrl: false,
    profileBadge: false
  },
  PREMIUM: {
    searchResults: 100,
    profileViews: 50,
    inMailCredits: 5,
    jobApplications: 50,
    savedSearches: 5,
    advancedFilters: true,
    analyticsAccess: true,
    prioritySupport: false,
    customUrl: true,
    profileBadge: true
  },
  BUSINESS: {
    searchResults: 500,
    profileViews: 200,
    inMailCredits: 15,
    jobApplications: 100,
    savedSearches: 20,
    advancedFilters: true,
    analyticsAccess: true,
    prioritySupport: true,
    customUrl: true,
    profileBadge: true
  },
  SALES_NAVIGATOR: {
    searchResults: 1000,
    profileViews: 500,
    inMailCredits: 50,
    jobApplications: 200,
    savedSearches: 50,
    advancedFilters: true,
    analyticsAccess: true,
    prioritySupport: true,
    customUrl: true,
    profileBadge: true
  },
  RECRUITER_LITE: {
    searchResults: 500,
    profileViews: 300,
    inMailCredits: 20,
    jobApplications: 150,
    savedSearches: 25,
    advancedFilters: true,
    analyticsAccess: true,
    prioritySupport: true,
    customUrl: true,
    profileBadge: true
  }
}

/**
 * Get user's premium tier
 */
export async function getUserTier(userId: string): Promise<PremiumTier> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { premiumTier: true, premiumExpiresAt: true }
  })

  if (!user) {
    return 'FREE'
  }

  // Check if premium is expired
  if (user.premiumExpiresAt && user.premiumExpiresAt < new Date()) {
    // Premium expired, downgrade to free
    await prisma.user.update({
      where: { id: userId },
      data: { premiumTier: 'FREE' }
    })
    return 'FREE'
  }

  return user.premiumTier
}

/**
 * Get feature limits for a user
 */
export async function getFeatureLimits(userId: string): Promise<FeatureLimits> {
  const tier = await getUserTier(userId)
  return TIER_LIMITS[tier]
}

/**
 * Check if user has access to a feature
 */
export async function hasFeatureAccess(
  userId: string,
  feature: keyof FeatureLimits
): Promise<boolean> {
  const limits = await getFeatureLimits(userId)
  const value = limits[feature]

  if (typeof value === 'boolean') {
    return value
  }

  // For numeric limits, return true if limit > 0
  return value > 0
}

/**
 * Check and enforce usage limits
 */
export async function checkUsageLimit(
  userId: string,
  feature: 'searchResults' | 'profileViews' | 'inMailCredits' | 'jobApplications' | 'savedSearches',
  currentUsage: number
): Promise<{ allowed: boolean; limit: number; remaining: number }> {
  const limits = await getFeatureLimits(userId)
  const limit = limits[feature] as number

  const remaining = Math.max(0, limit - currentUsage)
  const allowed = currentUsage < limit

  return { allowed, limit, remaining }
}

/**
 * Consume InMail credit
 */
export async function consumeInMailCredit(userId: string): Promise<boolean> {
  // In a real implementation, you'd track InMail usage in database
  // For now, just check if user has access
  const limits = await getFeatureLimits(userId)
  return limits.inMailCredits > 0
}

/**
 * Check if user can send InMail
 */
export async function canSendInMail(
  userId: string,
  recipientId: string
): Promise<{ allowed: boolean; reason?: string }> {
  // Check if users are already connected
  const connection = await prisma.connection.findFirst({
    where: {
      OR: [
        { fromUserId: userId, toUserId: recipientId, status: 'ACCEPTED' },
        { fromUserId: recipientId, toUserId: userId, status: 'ACCEPTED' }
      ]
    }
  })

  if (connection) {
    return { allowed: true }
  }

  // Check InMail credits
  const limits = await getFeatureLimits(userId)
  if (limits.inMailCredits === 0) {
    return {
      allowed: false,
      reason: 'You need a Premium subscription to send InMail messages'
    }
  }

  return { allowed: true }
}

/**
 * Check if user can view profile analytics
 */
export async function canViewAnalytics(userId: string): Promise<boolean> {
  return hasFeatureAccess(userId, 'analyticsAccess')
}

/**
 * Check if user can use advanced search filters
 */
export async function canUseAdvancedFilters(userId: string): Promise<boolean> {
  return hasFeatureAccess(userId, 'advancedFilters')
}

/**
 * Upgrade user to premium tier
 */
export async function upgradeToPremium(
  userId: string,
  tier: PremiumTier,
  durationDays: number = 30
): Promise<boolean> {
  try {
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + durationDays)

    await prisma.user.update({
      where: { id: userId },
      data: {
        premiumTier: tier,
        premiumExpiresAt: expiresAt
      }
    })

    return true
  } catch (error) {
    console.error('Upgrade to premium error:', error)
    return false
  }
}

/**
 * Cancel premium subscription
 */
export async function cancelPremium(userId: string): Promise<boolean> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        premiumTier: 'FREE',
        premiumExpiresAt: null
      }
    })

    return true
  } catch (error) {
    console.error('Cancel premium error:', error)
    return false
  }
}
