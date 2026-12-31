'use client'

import React, { useState, useMemo } from 'react'
import {
  CreditCard,
  Check,
  X,
  ChevronRight,
  AlertCircle,
  Download,
  Settings,
  Eye,
  TrendingUp,
  Gift,
  Lock,
  Clock,
  Zap
} from 'lucide-react'
import {
  useSubscription,
  useUpgradeSubscription,
  useBilling,
  usePromoCode,
  useTierComparison,
  useFeatureAccess,
  useCancellation,
  useAutoRenewal
} from '@/app/hooks/usePremium'
import {
  getTierInfo,
  PremiumTier,
  calculateAnnualSavings,
  getSubscriptionStatusDisplay,
  daysUntilRenewal,
  formatUsagePercentage,
  isCloseToLimit,
  calculateDiscountedPrice
} from '@/lib/premium-utils'

/**
 * Main Premium Dashboard Component
 */
export default function PremiumSubscriptionDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'upgrade' | 'billing' | 'settings'>(
    'overview'
  )
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [selectedTier, setSelectedTier] = useState<PremiumTier | null>(null)

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 p-4 md:p-8'>
      <div className='max-w-7xl mx-auto'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-4xl font-bold text-gray-900 mb-2'>Premium Subscription</h1>
          <p className='text-gray-600'>Manage your subscription and billing</p>
        </div>

        {/* Tab Navigation */}
        <div className='flex gap-2 mb-8 bg-white rounded-lg p-1 border border-gray-200 w-fit'>
          {['overview', 'upgrade', 'billing', 'settings'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-4 py-2 rounded-md font-medium transition-all ${
                activeTab === tab
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'upgrade' && <UpgradeTab />}
        {activeTab === 'billing' && <BillingTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </div>
    </div>
  )
}

/**
 * Overview Tab Component
 */
function OverviewTab() {
  const { subscription, getCurrentTierInfo, daysUntilRenew, isActive } = useSubscription()
  const { subscription: featureSub } = useFeatureAccess()

  if (!subscription) {
    return (
      <div className='bg-white rounded-lg border border-gray-200 p-8 text-center'>
        <p className='text-gray-600'>Loading subscription data...</p>
      </div>
    )
  }

  const tierInfo = getCurrentTierInfo()
  const statusDisplay = getSubscriptionStatusDisplay(subscription.status)
  const daysLeft = daysUntilRenew()

  return (
    <div className='space-y-6'>
      {/* Status Card */}
      <div className='bg-white rounded-lg border border-gray-200 p-6'>
        <div className='flex items-start justify-between'>
          <div>
            <h2 className='text-2xl font-bold text-gray-900 mb-2'>{tierInfo?.displayName}</h2>
            <p className='text-gray-600 mb-4'>{tierInfo?.description}</p>
            <div className='flex gap-4 flex-wrap'>
              <div>
                <p className='text-sm text-gray-500'>Status</p>
                <div className={`inline-block px-3 py-1 rounded-full ${statusDisplay.color} text-sm font-medium mt-1`}>
                  {statusDisplay.icon} {statusDisplay.label}
                </div>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Billing Cycle</p>
                <p className='font-medium text-gray-900 mt-1'>{subscription.billingCycle}</p>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Next Renewal</p>
                <p className='font-medium text-gray-900 mt-1'>{daysLeft} days</p>
              </div>
              <div>
                <p className='text-sm text-gray-500'>Monthly Cost</p>
                <p className='font-medium text-gray-900 mt-1'>${tierInfo?.monthlyPrice}/mo</p>
              </div>
            </div>
          </div>
          {tierInfo && <div className='text-5xl'>{tierInfo.icon}</div>}
        </div>
      </div>

      {/* Features Grid */}
      {tierInfo && <FeaturesGrid tier={subscription.currentTier} />}

      {/* Usage Metrics */}
      {subscription.monthlyUsage && (
        <div className='bg-white rounded-lg border border-gray-200 p-6'>
          <h3 className='text-xl font-bold text-gray-900 mb-4'>Monthly Usage</h3>
          <UsageMetricsGrid usage={subscription.monthlyUsage} tier={subscription.currentTier} />
        </div>
      )}
    </div>
  )
}

/**
 * Features Grid Component
 */
function FeaturesGrid({ tier }: { tier: PremiumTier }) {
  const tierInfo = getTierInfo(tier)
  const features = [
    {
      name: 'Profile Views',
      value: tierInfo.limits.profileViewsPerMonth,
      icon: Eye
    },
    {
      name: 'Search Exports',
      value: tierInfo.limits.searchExports,
      icon: Download
    },
    {
      name: 'InMail Credits',
      value: tierInfo.limits.inMailCredits,
      icon: Zap
    },
    {
      name: 'Advanced Search',
      value: tierInfo.limits.advancedSearch ? 'Included' : 'Not included',
      icon: Lock
    },
    {
      name: 'No Ads',
      value: tierInfo.limits.noAds ? 'Yes' : 'No',
      icon: Zap
    },
    {
      name: 'Job Postings',
      value: tierInfo.limits.jobPostings,
      icon: TrendingUp
    }
  ]

  return (
    <div className='bg-white rounded-lg border border-gray-200 p-6'>
      <h3 className='text-xl font-bold text-gray-900 mb-4'>Your Features</h3>
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
        {features.map((feature, idx) => {
          const Icon = feature.icon
          return (
            <div key={idx} className='flex items-start gap-3 p-3 bg-gray-50 rounded-lg'>
              <Icon className='w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5' />
              <div>
                <p className='text-sm text-gray-600'>{feature.name}</p>
                <p className='font-semibold text-gray-900'>
                  {typeof feature.value === 'number' ? feature.value.toLocaleString() : feature.value}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Usage Metrics Grid Component
 */
function UsageMetricsGrid({
  usage,
  tier
}: {
  usage: any,
  tier: PremiumTier
}) {
  const tierInfo = getTierInfo(tier)
  const limits = tierInfo.limits

  const metrics = [
    {
      name: 'Profile Views',
      used: usage.profileViews,
      limit: limits.profileViewsPerMonth
    },
    {
      name: 'Search Exports',
      used: usage.searchExports,
      limit: limits.searchExports
    },
    {
      name: 'InMails Sent',
      used: usage.inMailsSent,
      limit: limits.inMailCredits
    },
    {
      name: 'Advanced Searches',
      used: usage.advancedSearches,
      limit: 999
    }
  ]

  return (
    <div className='space-y-3'>
      {metrics.map((metric, idx) => {
        const percentage = formatUsagePercentage(metric.used, metric.limit)
        const isClose = isCloseToLimit(metric.used, metric.limit)

        return (
          <div key={idx}>
            <div className='flex justify-between items-center mb-1'>
              <p className='text-sm font-medium text-gray-900'>{metric.name}</p>
              <p className={`text-sm font-semibold ${isClose ? 'text-orange-600' : 'text-gray-600'}`}>
                {metric.used} / {metric.limit}
              </p>
            </div>
            <div className='w-full bg-gray-200 rounded-full h-2'>
              <div
                className={`h-2 rounded-full transition-all ${
                  percentage >= 100
                    ? 'bg-red-500'
                    : isClose
                      ? 'bg-orange-500'
                      : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Upgrade Tab Component
 */
function UpgradeTab() {
  const { subscription } = useSubscription()
  const { calculateUpgrade, upgradeData, loading: upgradeLoading } = useUpgradeSubscription()
  const { allTiers, getTiersInfo } = useTierComparison()
  const [selectedTier, setSelectedTier] = useState<PremiumTier>('PREMIUM')
  const [selectedBilling, setSelectedBilling] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY')

  const tiers = getTiersInfo()
  const { savings, percent } = calculateAnnualSavings(
    getTierInfo(selectedTier).monthlyPrice,
    getTierInfo(selectedTier).annualPrice
  )

  return (
    <div className='space-y-8'>
      {/* Pricing Cards */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4'>
        {tiers.map((tier) => {
          const isSelected = selectedTier === tier.tier
          const isCurrent = tier.tier === subscription?.currentTier
          const price = selectedBilling === 'MONTHLY' ? tier.monthlyPrice : tier.annualPrice / 12
          const savings = selectedBilling === 'ANNUAL' ? calculateAnnualSavings(tier.monthlyPrice, tier.annualPrice).savings : 0

          return (
            <div
              key={tier.tier}
              className={`relative rounded-lg border-2 p-6 transition-all cursor-pointer ${
                isSelected
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-blue-300'
              }`}
              onClick={() => setSelectedTier(tier.tier)}
            >
              {tier.popular && (
                <div className='absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2'>
                  <span className='bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1 rounded-full text-sm font-semibold'>
                    Most Popular
                  </span>
                </div>
              )}
              {isCurrent && (
                <div className='mb-3 px-3 py-1 bg-green-100 text-green-700 rounded text-xs font-semibold inline-block'>
                  ✓ Current Plan
                </div>
              )}

              <div className='text-3xl mb-2'>{tier.icon}</div>
              <h3 className='text-lg font-bold text-gray-900 mb-1'>{tier.displayName}</h3>
              <p className='text-sm text-gray-600 mb-4'>{tier.targetAudience}</p>

              <div className='mb-4'>
                <div className='text-3xl font-bold text-gray-900'>
                  ${price.toFixed(2)}
                </div>
                <p className='text-sm text-gray-600'>/month</p>
                {savings > 0 && (
                  <p className='text-xs text-green-600 font-semibold mt-2'>
                    Save ${savings.toFixed(2)}/year
                  </p>
                )}
              </div>

              <button
                className={`w-full py-2 rounded-lg font-semibold transition-all ${
                  isCurrent
                    ? 'bg-gray-100 text-gray-600 cursor-not-allowed'
                    : isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
                disabled={isCurrent}
              >
                {isCurrent ? 'Current Plan' : 'Select'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Billing Cycle Toggle */}
      <div className='bg-white rounded-lg border border-gray-200 p-6'>
        <h3 className='text-lg font-bold text-gray-900 mb-4'>Billing Cycle</h3>
        <div className='flex gap-4'>
          {(['MONTHLY', 'ANNUAL'] as const).map((cycle) => (
            <button
              key={cycle}
              onClick={() => setSelectedBilling(cycle)}
              className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all border-2 ${
                selectedBilling === cycle
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
              }`}
            >
              <div className='text-lg font-bold'>
                {cycle === 'MONTHLY' ? 'Monthly' : 'Annual'}
              </div>
              <div className='text-sm'>
                {cycle === 'MONTHLY'
                  ? `$${getTierInfo(selectedTier).monthlyPrice}/month`
                  : `$${getTierInfo(selectedTier).annualPrice}/year`}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Feature Comparison */}
      <FeatureComparisonTable />

      {/* Promo Code Section */}
      <PromoCodeInput />
    </div>
  )
}

/**
 * Feature Comparison Table
 */
function FeatureComparisonTable() {
  const { compareTiers } = useTierComparison()

  const features = [
    { name: 'Profile Views', key: 'profileViewsPerMonth' }, { name: 'Search Exports', key: 'searchExports' }, { name: 'InMail Credits', key: 'inMailCredits' }, { name: 'Advanced Search', key: 'advancedSearch' }, { name: 'Ad-Free Experience', key: 'noAds' }
  ]

  return (
    <div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
      <div className='p-6 border-b border-gray-200'>
        <h3 className='text-lg font-bold text-gray-900'>Feature Comparison</h3>
      </div>
      <div className='overflow-x-auto'>
        <table className='w-full'>
          <thead>
            <tr className='border-b border-gray-200'>
              <th className='px-6 py-3 text-left text-sm font-semibold text-gray-900'>Feature</th>,
              {(['BASIC', 'PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'] as const).map((tier) => (
                <th
                  key={tier}
                  className='px-6 py-3 text-center text-sm font-semibold text-gray-900'
                >,
                  {getTierInfo(tier).displayName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>,
            {features.map((feature, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className='px-6 py-3 text-sm text-gray-900 font-medium'>{feature.name}</td>,
                {(['BASIC', 'PREMIUM', 'PREMIUM_PLUS', 'SALES_NAV', 'RECRUITER'] as const).map((tier) => {
                  const tierInfo = getTierInfo(tier)
                  const value = (tierInfo.limits as any)[feature.key]
                  const hasAccess = value !== false && value !== 0

                  return (
                    <td key={tier} className='px-6 py-3 text-center'>,
                      {hasAccess ? (
                        <Check className='w-5 h-5 text-green-600 mx-auto' />
                      ) : (
                        <X className='w-5 h-5 text-gray-300 mx-auto' />
                      )}, {typeof value === 'number' && value > 0 && (
                        <p className='text-xs text-gray-600 mt-1'>{value.toLocaleString()}</p>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/**
 * Promo Code Input Component
 */
function PromoCodeInput() {
  const { validateCode, appliedPromo, error, loading } = usePromoCode()
  const [code, setCode] = useState('')
  const [selectedTier, setSelectedTier] = useState<PremiumTier>('PREMIUM')

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await validateCode(code, selectedTier)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className='bg-white rounded-lg border border-gray-200 p-6'>
      <h3 className='text-lg font-bold text-gray-900 mb-4 flex items-center gap-2'>
        <Gift className='w-5 h-5' />
        Apply Promo Code
      </h3>
      <form onSubmit={handleValidate} className='flex gap-2'>
        <input
          type='text'
          placeholder='Enter promo code'
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className='flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
        />
        <button
          type='submit'
          disabled={loading || !code}
          className='px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50'
        >
          {loading ? 'Validating...' : 'Apply'}
        </button>
      </form>
      {appliedPromo && (
        <div className='mt-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2'>
          <Check className='w-5 h-5 text-green-600 flex-shrink-0 mt-0.5' />
          <div>
            <p className='font-semibold text-green-900'>Promo Applied!</p>
            <p className='text-sm text-green-700'>{appliedPromo.description}</p>
          </div>
        </div>
      )}
      {error && (
        <div className='mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2'>
          <AlertCircle className='w-5 h-5 text-red-600 flex-shrink-0 mt-0.5' />
          <p className='text-sm text-red-700'>{error}</p>
        </div>
      )}
    </div>
  )
}

/**
 * Billing Tab Component
 */
function BillingTab() {
  const { invoices, paymentMethods, loading, error, downloadInvoice } = useBilling()
  const [showAddPayment, setShowAddPayment] = useState(false)

  return (
    <div className='space-y-6'>
      {/* Payment Methods Section */}
      <div className='bg-white rounded-lg border border-gray-200 p-6'>
        <div className='flex justify-between items-center mb-4'>
          <h3 className='text-lg font-bold text-gray-900'>Payment Methods</h3>
          <button
            onClick={() => setShowAddPayment(!showAddPayment)}
            className='px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700'
          >
            + Add Payment Method
          </button>
        </div>

        {paymentMethods.length > 0 ? (
          <div className='space-y-3'>
            {paymentMethods.map((pm) => (
              <div key={pm.id} className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'>
                <div className='flex items-center gap-3'>
                  <CreditCard className='w-5 h-5 text-gray-600' />
                  <div>
                    <p className='font-medium text-gray-900'>
                      {pm.cardDetails
                        ? `${pm.cardDetails.brand} ending in ${pm.cardDetails.lastFour}`
                        : `Bank account ending in ${pm.bankDetails?.lastFour}`}
                    </p>
                    <p className='text-sm text-gray-600'>
                      {pm.isDefault ? 'Default payment method' : 'Not default'}
                    </p>
                  </div>
                </div>
                <ChevronRight className='w-5 h-5 text-gray-400' />
              </div>
            ))}
          </div>
        ) : (
          <p className='text-gray-600 py-4'>No payment methods added yet.</p>
        )}
      </div>

      {/* Invoices Section */}
      <div className='bg-white rounded-lg border border-gray-200 p-6'>
        <h3 className='text-lg font-bold text-gray-900 mb-4'>Billing History</h3>
        {invoices.length > 0 ? (
          <div className='space-y-2'>
            {invoices.map((invoice) => (
              <div
                key={invoice.id}
                className='flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100'
              >
                <div>
                  <p className='font-medium text-gray-900'>${invoice.amount.toFixed(2)}</p>
                  <p className='text-sm text-gray-600'>{new Date(invoice.issueDate).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={() => downloadInvoice(invoice.id)}
                  className='p-2 hover:bg-white rounded-lg'
                >
                  <Download className='w-5 h-5 text-blue-600' />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className='text-gray-600 py-4'>No invoices yet.</p>
        )}
      </div>
    </div>
  )
}

/**
 * Settings Tab Component
 */
function SettingsTab() {
  const { subscription } = useSubscription()
  const { toggleAutoRenewal, loading: renewalLoading } = useAutoRenewal()
  const { initiateCancel, loading: cancelLoading } = useCancellation()

  return (
    <div className='space-y-6'>
      {/* Auto-Renewal Settings */}
      <div className='bg-white rounded-lg border border-gray-200 p-6'>
        <h3 className='text-lg font-bold text-gray-900 mb-4 flex items-center gap-2'>
          <Clock className='w-5 h-5' />
          Auto-Renewal
        </h3>
        <div className='flex items-center justify-between'>
          <div>
            <p className='text-gray-900 font-medium'>
              {subscription?.autoRenew ? 'Auto-renewal is on' : 'Auto-renewal is off'}
            </p>
            <p className='text-sm text-gray-600'>
              Your subscription will {subscription?.autoRenew ? '' : 'not'} automatically renew
            </p>
          </div>
          <button
            onClick={() => toggleAutoRenewal(!subscription?.autoRenew)}
            disabled={renewalLoading}
            className={`px-4 py-2 rounded-lg font-medium ${
              subscription?.autoRenew
                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {renewalLoading ? 'Updating...' : subscription?.autoRenew ? 'Turn Off' : 'Turn On'}
          </button>
        </div>
      </div>

      {/* Cancellation Section */}
      <div className='bg-white rounded-lg border border-gray-200 p-6'>
        <h3 className='text-lg font-bold text-gray-900 mb-4 flex items-center gap-2'>
          <AlertCircle className='w-5 h-5 text-red-600' />
          Danger Zone
        </h3>
        <div className='space-y-3'>
          <button
            onClick={() => initiateCancel()}
            disabled={cancelLoading}
            className='w-full px-4 py-3 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200 disabled:opacity-50'
          >
            {cancelLoading ? 'Processing...' : 'Cancel Subscription'}
          </button>
          <p className='text-sm text-gray-600'>
            Cancel your subscription anytime. You'll lose access to premium features at the end of your billing cycle.
          </p>
        </div>
      </div>
    </div>
  )
}