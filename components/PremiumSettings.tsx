'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Star, Check, Lock, ChevronRight } from 'lucide-react'

interface PremiumStatus {
  hasBadge: boolean
  tier: 'PREMIUM' | 'BUSINESS' | 'RECRUITER_LITE' | null
  memberSince: string | null
}

export function PremiumSettings() {
  const [premiumStatus, setPremiumStatus] = useState<PremiumStatus>({
    hasBadge: false,
    tier: null,
    memberSince: null,
  })
  const [showBadge, setShowBadge] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Fetch premium status on mount
  useEffect(() => {
    fetchPremiumStatus()
  }, [])

  const fetchPremiumStatus = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/premium/badge')
      if (!response.ok) throw new Error('Failed to fetch premium status')
      
      const data = await response.json()
      setPremiumStatus(data)
      setShowBadge(data.hasBadge)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleBadge = async () => {
    if (!premiumStatus.hasBadge) {
      alert('Upgrade to Premium to display your badge')
      return
    }

    try {
      setSaving(true)
      const response = await fetch('/api/premium/badge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showBadge: !showBadge }),
      })

      if (!response.ok) throw new Error('Failed to update badge visibility')
      
      setShowBadge(!showBadge)
      alert('Badge visibility updated')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  const tierBadges = {
    PREMIUM: {
      icon: '⭐',
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      label: 'Premium',
      benefits: [
        'Premium badge on profile',
        'Access to exclusive features',
        'Priority support',
      ],
    },
    BUSINESS: {
      icon: '💼',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      label: 'Premium Business',
      benefits: [
        'All Premium features',
        'InMail messaging',
        'Advanced search filters',
        'Priority customer support',
      ],
    },
    RECRUITER_LITE: {
      icon: '🎯',
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      label: 'Recruiter Lite',
      benefits: [
        'Recruiter tools',
        'Job posting',
        'Applicant tracking',
      ],
    },
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Premium Status Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Star className="h-6 w-6 text-yellow-500" />
          Premium Membership
        </h2>

        {premiumStatus.hasBadge && premiumStatus.tier ? (
          <div className={`${tierBadges[premiumStatus.tier]?.bg} border ${tierBadges[premiumStatus.tier]?.border} rounded-lg p-6 mb-6`}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className={`text-sm font-semibold ${tierBadges[premiumStatus.tier]?.color}`}>
                  {tierBadges[premiumStatus.tier]?.icon} {tierBadges[premiumStatus.tier]?.label}
                </p>
                {premiumStatus.memberSince && (
                  <p className="text-xs text-gray-600 mt-1">
                    Member since {new Date(premiumStatus.memberSince).toLocaleDateString()}
                  </p>
                )}
              </div>
              <Check className={`h-6 w-6 ${tierBadges[premiumStatus.tier]?.color}`} />
            </div>

            <div className="space-y-2 mb-6">
              {tierBadges[premiumStatus.tier]?.benefits.map((benefit, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                  <Check className="h-4 w-4 text-green-600" />
                  {benefit}
                </div>
              ))}
            </div>

            {/* Badge Visibility Toggle */}
            <div className="border-t border-gray-300 pt-4">
              <label className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900">
                  Show Premium Badge on Profile
                </span>
                <button
                  onClick={handleToggleBadge}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    showBadge ? 'bg-blue-600' : 'bg-gray-300'
                  } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      showBadge ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>
              <p className="text-xs text-gray-600 mt-2">
                {showBadge
                  ? 'Your premium badge is visible to everyone on your profile'
                  : 'Your premium badge is hidden. Toggle to show it publicly.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="h-6 w-6 text-blue-600" />
              <h3 className="font-semibold text-gray-900">Unlock Premium Features</h3>
            </div>
            <p className="text-sm text-gray-700 mb-4">
              Upgrade your account to access exclusive features and showcase your professional achievements with a premium badge.
            </p>
            <Link href="/premium" className="flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700 transition-colors">
              Explore Premium Plans
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Premium Features Overview */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-6">Premium Features</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Profile Badge */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3 mb-3">
              <Star className="h-5 w-5 text-yellow-500 mt-0.5" />
              <div>
                <h4 className="font-semibold text-gray-900">Premium Badge</h4>
                <p className="text-xs text-gray-600 mt-1">
                  Display a premium badge on your profile to stand out
                </p>
              </div>
            </div>
            {premiumStatus.hasBadge ? (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <Check className="h-3 w-3" /> Unlocked
              </p>
            ) : (
              <p className="text-xs text-gray-600">Premium only</p>
            )}
          </div>

          {/* Featured Content */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3 mb-3">
              <Star className="h-5 w-5 text-yellow-500 mt-0.5" />
              <div>
                <h4 className="font-semibold text-gray-900">Featured Articles</h4>
                <p className="text-xs text-gray-600 mt-1">
                  Promote your articles to reach more professionals
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-600">Premium only</p>
          </div>

          {/* InMail */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3 mb-3">
              <Star className="h-5 w-5 text-yellow-500 mt-0.5" />
              <div>
                <h4 className="font-semibold text-gray-900">InMail Credits</h4>
                <p className="text-xs text-gray-600 mt-1">
                  Send messages to anyone outside your network
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-600">Premium only</p>
          </div>

          {/* Advanced Search */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3 mb-3">
              <Star className="h-5 w-5 text-yellow-500 mt-0.5" />
              <div>
                <h4 className="font-semibold text-gray-900">Advanced Search</h4>
                <p className="text-xs text-gray-600 mt-1">
                  Filter and search for the right professionals
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-600">Premium only</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
          {error}
        </div>
      )}
    </div>
  )
}
