/**
 * Premium Subscriptions & Monetization System Utilities
 * MXLinkin Premium tiers, feature access, and billing management
 */

export type PremiumTier = 'BASIC' | 'PREMIUM' | 'PREMIUM_PLUS' | 'SALES_NAV' | 'RECRUITER'
export type BillingCycle = 'MONTHLY' | 'ANNUAL'
export type PaymentStatus = 'PENDING' | 'ACTIVE' | 'FAILED' | 'CANCELLED' | 'PAUSED'
export type PaymentMethodType = 'CREDIT_CARD' | 'DEBIT_CARD' | 'PAYPAL' | 'BANK_ACCOUNT'
export type FeatureAccess = 'FREE' | 'PREMIUM' | 'PREMIUM_PLUS' | 'SALES_NAV' | 'RECRUITER'

export interface PremiumTierInfo {
  tier: PremiumTier
  displayName: string
  description: string
  monthlyPrice: number
  annualPrice: number
  currency: string
  features: PremiumFeature[]
  limits: FeatureLimits
  targetAudience: string
  icon: string
  color: string
  popular?: boolean
  discount?: number
}

export interface PremiumFeature {
  id: string
  name: string
  description: string
  icon: string
  tiers: PremiumTier[]
  premium: boolean
  premiumPlus: boolean
  salesNav: boolean
  recruiter: boolean
}

export interface FeatureLimits {
  profileViewsPerMonth: number
  searchExports: number
  inMailCredits: number
  profileViews: number
  advancedSearch: boolean
  noAds: boolean
  CV: number
  jobPostings: number
  candidateSearches: number
}

export interface UserSubscription {
  id: string
  userId: string
  currentTier: PremiumTier
  previousTiers: PremiumTier[]
  billingCycle: BillingCycle
  status: PaymentStatus
  startDate: string
  renewalDate: string
  cancelledAt?: string
  pausedAt?: string
  autoRenew: boolean
  paymentMethodId?: string
  monthlySpend: number
  annualSpend: number
  monthlyUsage: UsageMetrics
  cancelReason?: string
  createdAt: string
  updatedAt: string
}

export interface UsageMetrics {
  profileViews: number
  searchExports: number
  inMailsSent: number
  inMailsViewed: number
  advancedSearches: number
  jobPostings: number
  candidateSearches: number
  lastReset: string
}

export interface PaymentMethod {
  id: string
  userId: string
  type: PaymentMethodType
  isDefault: boolean
  cardDetails?: {
    lastFour: string
    brand: string
    expiryMonth: number
    expiryYear: number
    cardholderName: string
  }
  bankDetails?: {
    lastFour: string
    bankName: string
    accountType: string
  }
  paypalEmail?: string
  billingAddress: {
    street: string
    city: string
    state?: string
    country: string
    postalCode: string
  }
  createdAt: string
  updatedAt: string
}

export interface Invoice {
  id: string
  userId: string
  subscriptionId: string
  amount: number
  currency: string
  billingCycle: BillingCycle
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
  issueDate: string
  dueDate: string
  paidDate?: string
  items: InvoiceItem[]
  paymentMethodId?: string
  description?: string
  downloadUrl?: string
}

export interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
  totalPrice: number
  startDate: string
  endDate: string
}

export interface UpgradePromotion {
  id: string
  code: string
  description: string
  discountType: 'PERCENTAGE' | 'FIXED'
  discountValue: number
  appliesTo: PremiumTier[]
  maxUses: number
  usedCount: number
  expiresAt: string
  minDurationMonths: number
  isActive: boolean
}

export interface FeatureAccessLog {
  id: string
  userId: string
  feature: string
  tier: PremiumTier
  accessedAt: string
  outcome: 'ALLOWED' | 'DENIED_FREE' | 'LIMIT_REACHED'
  limitUsed?: number
  limitMax?: number
}

export interface PremiumAnalytics {
  subscriberCount: number
  churnRate: number
  mrr: number
  arr: number
  averageRevenuePerUser: number
  tierDistribution: Record<PremiumTier, number>
  conversionRate: number
  upgradedLastMonth: number
  downgradedLastMonth: number
  cancellations: number
}

export interface AdFreePeriod {
  id: string
  userId: string
  startDate: string
  endDate: string
  tier: PremiumTier
  reason: string
}

/**
 * Get tier info
 */
export function getTierInfo(tier: PremiumTier): PremiumTierInfo {
  const tiers: Record<PremiumTier, PremiumTierInfo> = {
    BASIC: {
      tier: 'BASIC',
      displayName: 'Basic',
      description: 'Free limited access',
      monthlyPrice: 0,
      annualPrice: 0,
      currency: 'USD',
      features: [],
      limits: {
        profileViewsPerMonth: 5,
        searchExports: 0,
        inMailCredits: 0,
        profileViews: 0,
        advancedSearch: false,
        noAds: false,
        CV: 0,
        jobPostings: 0,
        candidateSearches: 0,
      },
      targetAudience: 'Free users',
      icon: '👤',
      color: 'gray',
    },
    PREMIUM: {
      tier: 'PREMIUM',
      displayName: 'Premium',
      description: 'For job seekers',
      monthlyPrice: 39.99,
      annualPrice: 299.99,
      currency: 'USD',
      features: [],
      limits: {
        profileViewsPerMonth: 300,
        searchExports: 3,
        inMailCredits: 5,
        profileViews: 300,
        advancedSearch: true,
        noAds: true,
        CV: 5,
        jobPostings: 0,
        candidateSearches: 0,
      },
      targetAudience: 'Job seekers',
      icon: '💼',
      color: 'blue',
      popular: true,
    },
    PREMIUM_PLUS: {
      tier: 'PREMIUM_PLUS',
      displayName: 'Premium Plus',
      description: 'For active job seekers',
      monthlyPrice: 59.99,
      annualPrice: 479.99,
      currency: 'USD',
      features: [],
      limits: {
        profileViewsPerMonth: 500,
        searchExports: 10,
        inMailCredits: 15,
        profileViews: 500,
        advancedSearch: true,
        noAds: true,
        CV: 10,
        jobPostings: 0,
        candidateSearches: 0,
      },
      targetAudience: 'Active job seekers',
      icon: '⭐',
      color: 'purple',
    },
    SALES_NAV: {
      tier: 'SALES_NAV',
      displayName: 'Sales Navigator',
      description: 'For sales professionals',
      monthlyPrice: 99.99,
      annualPrice: 799.99,
      currency: 'USD',
      features: [],
      limits: {
        profileViewsPerMonth: 1000,
        searchExports: 50,
        inMailCredits: 50,
        profileViews: 1000,
        advancedSearch: true,
        noAds: true,
        CV: 25,
        jobPostings: 0,
        candidateSearches: 100,
      },
      targetAudience: 'Sales professionals',
      icon: '📊',
      color: 'orange',
    },
    RECRUITER: {
      tier: 'RECRUITER',
      displayName: 'Recruiter',
      description: 'For recruiting teams',
      monthlyPrice: 299.99,
      annualPrice: 2399.99,
      currency: 'USD',
      features: [],
      limits: {
        profileViewsPerMonth: 5000,
        searchExports: 500,
        inMailCredits: 500,
        profileViews: 5000,
        advancedSearch: true,
        noAds: true,
        CV: 100,
        jobPostings: 50,
        candidateSearches: 5000,
      },
      targetAudience: 'Recruiters',
      icon: '👥',
      color: 'red',
    },
  }

  return tiers[tier]
}

/**
 * Calculate discount price
 */
export function calculateDiscountedPrice(
  basePrice: number,
  discountPercent: number
): number {
  return Math.round((basePrice * (100 - discountPercent)) / 100 * 100) / 100
}

/**
 * Calculate annual savings
 */
export function calculateAnnualSavings(
  monthlyPrice: number,
  annualPrice: number
): { savings: number; percent: number } {
  const yearlyMonthly = monthlyPrice * 12
  const savings = yearlyMonthly - annualPrice
  const percent = Math.round((savings / yearlyMonthly) * 100)

  return { savings: Math.round(savings * 100) / 100, percent }
}

/**
 * Check feature access
 */
export function checkFeatureAccess(
  tier: PremiumTier,
  featureName: string,
  currentUsage?: number,
  limit?: number
): { allowed: boolean; reason?: string } {
  const tierInfo = getTierInfo(tier)
  const limits = tierInfo.limits

  // Check tier-based access
  const tierAccess: Record<string, PremiumTier[]> = {
    advancedSearch: ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'],
    noAds: ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'],
    inMail: ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'],
    profileViews: ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'],
    CV: ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'],
    searchExport: ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'],
    jobPostings: ['RECRUITER'],
    candidateSearch: ['SALES_NAV', 'RECRUITER'],
  }

  if (tierAccess[featureName] && !tierAccess[featureName].includes(tier)) {
    return { allowed: false, reason: 'Feature not available in your tier' }
  }

  // Check usage limits
  if (currentUsage !== undefined && limit !== undefined && currentUsage >= limit) {
    return { allowed: false, reason: 'Monthly limit reached' }
  }

  return { allowed: true }
}

/**
 * Calculate monthly recurring revenue
 */
export function calculateMRR(subscriptions: UserSubscription[]): number {
  return subscriptions
    .filter((sub) => sub.status === 'ACTIVE')
    .reduce((total, sub) => {
      const tierInfo = getTierInfo(sub.currentTier)
      const monthlyPrice = tierInfo.monthlyPrice
      return total + monthlyPrice
    }, 0)
}

/**
 * Calculate annual recurring revenue
 */
export function calculateARR(subscriptions: UserSubscription[]): number {
  return calculateMRR(subscriptions) * 12
}

/**
 * Get subscription status display
 */
export function getSubscriptionStatusDisplay(status: PaymentStatus): {
  label: string
  color: string
  icon: string
} {
  const displays: Record<PaymentStatus, { label: string; color: string; icon: string }> = {
    PENDING: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700', icon: '⏳' },
    ACTIVE: { label: 'Active', color: 'bg-green-100 text-green-700', icon: '✅' },
    FAILED: { label: 'Failed', color: 'bg-red-100 text-red-700', icon: '❌' },
    CANCELLED: { label: 'Cancelled', color: 'bg-gray-100 text-gray-700', icon: '🚫' },
    PAUSED: { label: 'Paused', color: 'bg-blue-100 text-blue-700', icon: '⏸️' },
  }
  return displays[status]
}

/**
 * Days until renewal
 */
export function daysUntilRenewal(renewalDate: string): number {
  const renewal = new Date(renewalDate)
  const now = new Date()
  const diffTime = renewal.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return Math.max(0, diffDays)
}

/**
 * Format usage percentage
 */
export function formatUsagePercentage(used: number, limit: number): number {
  if (limit === 0) return 0
  return Math.round((used / limit) * 100)
}

/**
 * Check if close to limit
 */
export function isCloseToLimit(used: number, limit: number, threshold: number = 80): boolean {
  return formatUsagePercentage(used, limit) >= threshold
}

/**
 * Calculate churn rate
 */
export function calculateChurnRate(
  startSubscribers: number,
  endSubscribers: number,
  cancelledCount: number
): number {
  const avgSubscribers = (startSubscribers + endSubscribers) / 2
  if (avgSubscribers === 0) return 0
  return Math.round((cancelledCount / avgSubscribers) * 100 * 100) / 100
}

/**
 * Get tier comparison data
 */
export function getTierComparison(
  feature: keyof FeatureLimits
): Record<PremiumTier, number | boolean> {
  const comparison: Record<PremiumTier, number | boolean> = {
    BASIC: getTierInfo('BASIC').limits[feature],
    PREMIUM: getTierInfo('PREMIUM').limits[feature],
    PREMIUM_PLUS: getTierInfo('PREMIUM_PLUS').limits[feature],
    SALES_NAV: getTierInfo('SALES_NAV').limits[feature],
    RECRUITER: getTierInfo('RECRUITER').limits[feature],
  }
  return comparison
}

/**
 * Sort tiers by price
 */
export function sortTiersByPrice(): PremiumTier[] {
  return ['BASIC', 'PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'].sort((a, b) => {
    const priceA = getTierInfo(a as PremiumTier).monthlyPrice
    const priceB = getTierInfo(b as PremiumTier).monthlyPrice
    return priceA - priceB
  }) as PremiumTier[]
}

/**
 * Calculate upgrade cost
 */
export function calculateUpgradeCost(
  currentTier: PremiumTier,
  targetTier: PremiumTier,
  billingCycle: BillingCycle,
  daysRemaining: number,
  totalDaysInCycle: number
): number {
  const currentInfo = getTierInfo(currentTier)
  const targetInfo = getTierInfo(targetTier)

  const currentPrice = billingCycle === 'MONTHLY' ? currentInfo.monthlyPrice : currentInfo.annualPrice / 12
  const targetPrice = billingCycle === 'MONTHLY' ? targetInfo.monthlyPrice : targetInfo.annualPrice / 12

  const prorationDays = (daysRemaining / totalDaysInCycle) * (billingCycle === 'MONTHLY' ? 30 : 365)
  const dailyCost = (targetPrice - currentPrice) / (billingCycle === 'MONTHLY' ? 30 : 365)

  return Math.max(0, Math.round(dailyCost * prorationDays * 100) / 100)
}

/**
 * Validate promo code
 */
export function validatePromoCode(
  code: string,
  promoCode: UpgradePromotion,
  selectedTier: PremiumTier
): { valid: boolean; error?: string } {
  if (code !== promoCode.code) {
    return { valid: false, error: 'Invalid promo code' }
  }

  if (new Date() > new Date(promoCode.expiresAt)) {
    return { valid: false, error: 'Promo code has expired' }
  }

  if (promoCode.usedCount >= promoCode.maxUses) {
    return { valid: false, error: 'Promo code usage limit reached' }
  }

  if (!promoCode.appliesTo.includes(selectedTier)) {
    return { valid: false, error: 'Promo code not applicable to this tier' }
  }

  if (!promoCode.isActive) {
    return { valid: false, error: 'Promo code is inactive' }
  }

  return { valid: true }
}

/**
 * Format invoice number
 */
export function formatInvoiceNumber(invoiceId: string, date: string): string {
  const dateObj = new Date(date)
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const year = String(dateObj.getFullYear()).slice(-2)
  const sequence = invoiceId.slice(0, 5).toUpperCase()

  return `INV-${year}${month}-${sequence}`
}
