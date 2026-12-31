/**
 * Premium Subscriptions & Monetization Hooks
 * Complete state management for subscription, billing, and feature access
 */

'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import {
  PremiumTier,
  UserSubscription,
  PaymentMethod,
  Invoice,
  UpgradePromotion,
  PremiumAnalytics,
  BillingCycle,
  getTierInfo,
  calculateMRR,
  daysUntilRenewal,
  checkFeatureAccess,
  validatePromoCode,
  calculateUpgradeCost,
  calculateAnnualSavings
} from '@/lib/premium-utils'

/**
 * Hook for managing user subscription
 */
export function useSubscription() {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSubscription = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/subscriptions/current')
      if (!response.ok) throw new Error('Failed to fetch subscription')

      const data = await response.json()
      setSubscription(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSubscription()
  }, [fetchSubscription])

  const getCurrentTierInfo = useCallback(() => {
    if (!subscription) return null
    return getTierInfo(subscription.currentTier)
  }, [subscription])

  const daysUntilRenew = useCallback(() => {
    if (!subscription) return 0
    return daysUntilRenewal(subscription.renewalDate)
  }, [subscription])

  return {
    subscription,
    loading,
    error,
    fetchSubscription,
    getCurrentTierInfo,
    daysUntilRenew,
    isActive: subscription?.status === 'ACTIVE',
    isPremium: subscription && ['PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'].includes(subscription.currentTier)
  }
}

/**
 * Hook for upgrading or downgrading subscription
 */
export function useUpgradeSubscription() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [upgradeData, setUpgradeData] = useState<{
    cost: number
    savingsIfAnnual: number
  } | null>(null)

  const calculateUpgrade = useCallback(
    async (
      targetTier: PremiumTier,
      currentTier: PremiumTier,
      billingCycle: BillingCycle,
      daysRemaining: number,
      totalDaysInCycle: number
    ) => {
      try {
        setError(null)
        const cost = calculateUpgradeCost(
          currentTier,
          targetTier,
          billingCycle,
          daysRemaining,
          totalDaysInCycle
        )

        const { savings } = calculateAnnualSavings(
          getTierInfo(targetTier).monthlyPrice,
          getTierInfo(targetTier).annualPrice
        )

        setUpgradeData({ cost, savingsIfAnnual: savings })
        return { cost, savingsIfAnnual: savings }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to calculate upgrade')
        return null
      }
    },
    []
  )

  const processUpgrade = useCallback(
    async (targetTier: PremiumTier, paymentMethodId?: string, promoCode?: string) => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch('/api/subscriptions/upgrade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetTier,
            paymentMethodId,
            promoCode
          })
        })

        if (!response.ok) throw new Error('Upgrade failed')

        const data = await response.json()
        return data
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upgrade failed'
        setError(message)
        throw err
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return {
    loading,
    error,
    upgradeData,
    calculateUpgrade,
    processUpgrade
  }
}

/**
 * Hook for managing billing and invoices
 */
export function useBilling() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paymentMethods, setPaymentMethods] = useState<Array<any>>([])

  const fetchInvoices = useCallback(async (limit: number = 12) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/billing/invoices?limit=${limit}`)
      if (!response.ok) throw new Error('Failed to fetch invoices')

      const data = await response.json()
      setInvoices(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchPaymentMethods = useCallback(async () => {
    try {
      setError(null)

      const response = await fetch('/api/billing/payment-methods')
      if (!response.ok) throw new Error('Failed to fetch payment methods')

      const data = await response.json()
      setPaymentMethods(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  const addPaymentMethod = useCallback(
    async (
      type: string,
      cardDetails?: any,
      bankDetails?: any,
      billingAddress?: any
    ) => {
      try {
        setError(null)

        const response = await fetch('/api/billing/payment-methods', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type,
            cardDetails,
            bankDetails,
            billingAddress
          })
        })

        if (!response.ok) throw new Error('Failed to add payment method')

        const data = await response.json()
        setPaymentMethods((prev) => [...prev, data])
        return data
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        throw err
      }
    },
    []
  )

  const deletePaymentMethod = useCallback(async (paymentMethodId: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/billing/payment-methods/${paymentMethodId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete payment method')

      setPaymentMethods((prev) => prev.filter((pm) => pm.id !== paymentMethodId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    }
  }, [])

  const downloadInvoice = useCallback(
    async (invoiceId: string) => {
      try {
        setError(null)

        const response = await fetch(`/api/billing/invoices/${invoiceId}/download`)
        if (!response.ok) throw new Error('Failed to download invoice')

        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `invoice-${invoiceId}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Download failed')
        throw err
      }
    },
    []
  )

  useEffect(() => {
    fetchInvoices()
    fetchPaymentMethods()
  }, [fetchInvoices, fetchPaymentMethods])

  return {
    invoices,
    paymentMethods,
    loading,
    error,
    fetchInvoices,
    fetchPaymentMethods,
    addPaymentMethod,
    deletePaymentMethod,
    downloadInvoice
  }
}

/**
 * Hook for checking feature access
 */
export function useFeatureAccess() {
  const { subscription } = useSubscription()
  const [accessLog, setAccessLog] = useState<any[]>([])

  const checkAccess = useCallback(
    async (feature: string, currentUsage?: number, limit?: number) => {
      if (!subscription) {
        return { allowed: false, reason: 'Not authenticated' }
      }

      const result = checkFeatureAccess(subscription.currentTier, feature, currentUsage, limit)

      // Log the check
      await fetch('/api/subscriptions/feature-access-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feature,
          outcome: result.allowed ? 'ALLOWED' : 'DENIED_FREE',
          currentUsage,
          limit
        })
      })

      return result
    },
    [subscription])

  const logFeatureUsage = useCallback(
    async (feature: string, quantity: number = 1) => {
      if (!subscription) return

      try {
        await fetch('/api/subscriptions/feature-usage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            feature,
            quantity
          })
        })
      } catch (err) {
        console.error('Failed to log feature usage', err)
      }
    },
    [subscription])

  const getUsagePercentage = useCallback((feature: string, currentUsage: number) => {
    if (!subscription) return 0

    const tierInfo = getTierInfo(subscription.currentTier)
    const limit = (tierInfo.limits as any)[`${feature}PerMonth`] || (tierInfo.limits as any)[feature]

    if (!limit || limit === 0) return 0
    return Math.round((currentUsage / limit) * 100)
  }, [subscription])

  return {
    checkAccess,
    logFeatureUsage,
    getUsagePercentage,
    subscription
  }
}

/**
 * Hook for promotional codes and discounts
 */
export function usePromoCode() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [appliedPromo, setAppliedPromo] = useState<UpgradePromotion | null>(null)

  const validateCode = useCallback(async (code: string, targetTier: PremiumTier) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/subscriptions/validate-promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, targetTier })
      })

      if (!response.ok) throw new Error('Invalid promo code')

      const promoCode = await response.json()
      const validation = validatePromoCode(code, promoCode, targetTier)

      if (!validation.valid) {
        throw new Error(validation.error)
      }

      setAppliedPromo(promoCode)
      return promoCode
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const clearPromo = useCallback(() => {
    setAppliedPromo(null)
    setError(null)
  }, [])

  return {
    loading,
    error,
    appliedPromo,
    validateCode,
    clearPromo,
    discountPercent: appliedPromo?.discountValue || 0
  }
}

/**
 * Hook for managing subscription analytics
 */
export function useSubscriptionAnalytics() {
  const [analytics, setAnalytics] = useState<PremiumAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/subscriptions/analytics')
      if (!response.ok) throw new Error('Failed to fetch analytics')

      const data = await response.json()
      setAnalytics(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  return {
    analytics,
    loading,
    error,
    fetchAnalytics
  }
}

/**
 * Hook for cancellation flow
 */
export function useCancellation() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showRetentionOffer, setShowRetentionOffer] = useState(false)
  const [retentionOffer, setRetentionOffer] = useState<any>(null)

  const initiateCancel = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/subscriptions/initiate-cancel', {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to initiate cancellation')

      const data = await response.json()
      setShowRetentionOffer(true)
      setRetentionOffer(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const confirmCancel = useCallback(
    async (reason: string, feedback?: string) => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch('/api/subscriptions/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason, feedback })
        })

        if (!response.ok) throw new Error('Failed to cancel subscription')

        return await response.json()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        throw err
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const pauseSubscription = useCallback(async (months: number = 1) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/subscriptions/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ months })
      })

      if (!response.ok) throw new Error('Failed to pause subscription')

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    error,
    showRetentionOffer,
    retentionOffer,
    initiateCancel,
    confirmCancel,
    pauseSubscription
  }
}

/**
 * Hook for tier comparison
 */
export function useTierComparison() {
  const allTiers: PremiumTier[] = ['BASIC', 'PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER']

  const getTiersInfo = useCallback(() => {
    return allTiers.map((tier) => getTierInfo(tier))
  }, [])

  const compareTiers = useCallback((feature: keyof any) => {
    const comparison: Record<PremiumTier, number | boolean> = {} as any

    allTiers.forEach((tier) => {
      const tierInfo = getTierInfo(tier)
      comparison[tier] = (tierInfo.limits as any)[feature]
    })

    return comparison
  }, [])

  return {
    allTiers,
    getTiersInfo,
    compareTiers
  }
}

/**
 * Hook for managing auto-renewal settings
 */
export function useAutoRenewal() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleAutoRenewal = useCallback(async (enabled: boolean) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/subscriptions/auto-renewal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled })
      })

      if (!response.ok) throw new Error('Failed to update auto-renewal')

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    error,
    toggleAutoRenewal
  }
}
