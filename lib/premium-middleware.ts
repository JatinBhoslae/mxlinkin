import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

export type PremiumTier = 'FREE' | 'PREMIUM' | 'BUSINESS' | 'SALES_NAVIGATOR' | 'RECRUITER_LITE'

export interface PremiumFeatureAccess {
  hasAccess: boolean
  userTier: PremiumTier
  requiredTiers: readonly PremiumTier[]
  upgradeUrl?: string
}

// Premium feature definitions with tier requirements
export const PREMIUM_FEATURES = {
  // Learning features
  PREMIUM_COURSES: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  LEARNING_PATHS: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  CERTIFICATES: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  
  // InMail features
  INMAIL_BASIC: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  INMAIL_UNLIMITED: ['SALES_NAVIGATOR', 'RECRUITER_LITE'],
  
  // Sales Navigator features
  LEAD_BUILDER: ['SALES_NAVIGATOR', 'RECRUITER_LITE'],
  ADVANCED_SEARCH: ['SALES_NAVIGATOR', 'RECRUITER_LITE'],
  SAVED_LEADS: ['SALES_NAVIGATOR', 'RECRUITER_LITE'],
  SALES_INSIGHTS: ['SALES_NAVIGATOR'],
  
  // Recruiter features
  RECRUITER_SEARCH: ['RECRUITER_LITE'],
  APPLICANT_TRACKING: ['RECRUITER_LITE'],
  
  // Business features
  COMPANY_PAGES: ['BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  ANALYTICS: ['BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  
  // Profile features
  WHO_VIEWED_PROFILE: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  PROFILE_VIEWS_FULL: ['BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  OPEN_PROFILE: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  
  // Messaging features
  MESSAGE_PRIORITY: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  READ_RECEIPTS: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  
  // Groups
  UNLIMITED_GROUPS: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  
  // Job search
  APPLICANT_INSIGHTS: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
  FEATURED_APPLICANT: ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'],
} as const

export type PremiumFeature = keyof typeof PREMIUM_FEATURES

// InMail credit limits per tier
export const INMAIL_CREDITS: Record<PremiumTier, number> = {
  FREE: 0,
  PREMIUM: 5,
  BUSINESS: 15,
  SALES_NAVIGATOR: 50,
  RECRUITER_LITE: 100,
}

// Check if user has access to a premium feature
export async function checkPremiumAccess(
  feature: PremiumFeature
): Promise<PremiumFeatureAccess> {
  const session = await auth()
  
  if (!session?.user?.id) {
    return {
      hasAccess: false,
      userTier: 'FREE',
      requiredTiers: [...PREMIUM_FEATURES[feature]],
      upgradeUrl: '/premium',
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      premiumTier: true,
      premiumExpiresAt: true,
    },
  })

  const userTier = user?.premiumTier || 'FREE'
  const requiredTiers = [...PREMIUM_FEATURES[feature]]
  
  // Check if premium is expired
  const isExpired = user?.premiumExpiresAt && new Date(user.premiumExpiresAt) < new Date()
  const effectiveTier = isExpired ? 'FREE' : userTier

  const hasAccess = effectiveTier === 'FREE' ? false : requiredTiers.includes(effectiveTier)

  return {
    hasAccess,
    userTier: effectiveTier as PremiumTier,
    requiredTiers,
    upgradeUrl: hasAccess ? undefined : '/premium',
  }
}

// Middleware to protect premium routes
export async function requirePremium(feature: PremiumFeature) {
  const access = await checkPremiumAccess(feature)
  
  if (!access.hasAccess) {
    return NextResponse.json(
      {
        error: 'Premium feature',
        message: `This feature requires ${access.requiredTiers.join(' or ')} subscription`,
        userTier: access.userTier,
        requiredTiers: access.requiredTiers,
        upgradeUrl: access.upgradeUrl,
      },
      { status: 403 }
    )
  }

  return null
}

// Get user's premium tier
export async function getUserPremiumTier(): Promise<PremiumTier> {
  const session = await auth()
  
  if (!session?.user?.id) {
    return 'FREE'
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      premiumTier: true,
      premiumExpiresAt: true,
    },
  })

  // Check if expired
  const isExpired = user?.premiumExpiresAt && new Date(user.premiumExpiresAt) < new Date()
  
  return isExpired ? 'FREE' : (user?.premiumTier as PremiumTier || 'FREE')
}

// Check InMail credits remaining
export async function getInMailCreditsRemaining(): Promise<{
  total: number
  used: number
  remaining: number
}> {
  const tier = await getUserPremiumTier()
  const total = INMAIL_CREDITS[tier]

  if (total === 0) {
    return { total: 0, used: 0, remaining: 0 }
  }

  const session = await auth()
  if (!session?.user?.id) {
    return { total, used: 0, remaining: total }
  }

  // Count InMails sent this month
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const used = await prisma.message.count({
    where: {
      senderId: session.user.id,
      isInMail: true,
      sentAt: {
        gte: startOfMonth,
      },
    },
  })

  return {
    total,
    used,
    remaining: Math.max(0, total - used),
  }
}

// Premium tier benefits
export function getTierBenefits(tier: PremiumTier) {
  const benefits = {
    FREE: [
      'Basic profile',
      'Join groups',
      'Standard messaging',
      'Job search',
    ],
    PREMIUM: [
      'See who viewed your profile',
      '5 InMail credits/month',
      'Premium courses',
      'Applicant insights',
      'Profile badge',
    ],
    BUSINESS: [
      'Everything in Premium',
      '15 InMail credits/month',
      'Company page analytics',
      'Advanced search filters',
      'Priority customer support',
    ],
    SALES_NAVIGATOR: [
      'Everything in Business',
      '50 InMail credits/month',
      'Lead builder & recommendations',
      'Advanced lead & company search',
      'Sales insights',
      'CRM integration',
    ],
    RECRUITER_LITE: [
      'Everything in Business',
      '100 InMail credits/month',
      'Advanced candidate search',
      'Applicant tracking',
      'Recruitment analytics',
      'Job posting credits',
    ],
  }

  return benefits[tier] || benefits.FREE
}
