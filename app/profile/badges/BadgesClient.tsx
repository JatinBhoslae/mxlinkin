'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Award, Trophy, Shield, Star, CheckCircle, Clock, Loader2 } from 'lucide-react'

interface Badge {
  id: string
  name: string
  description: string
  badgeType: 'VERIFICATION' | 'ACHIEVEMENT' | 'SOCIAL_PROOF' | 'EXPERTISE' | 'MILESTONE'
  iconUrl?: string
  iconColor?: string
}

interface UserBadge {
  id: string
  awardedAt: string
  reason?: string
  badge: Badge
}

interface VerificationRequest {
  id: string
  status: 'PENDING' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED'
  createdAt: string
  resolvedAt?: string | null
}

export default function BadgesClient() {
  const { data: session } = useSession()
  const [userBadges, setUserBadges] = useState<UserBadge[]>([])
  const [allBadges, setAllBadges] = useState<Badge[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'earned' | 'available'>('earned')
  const [verificationRequest, setVerificationRequest] = useState<VerificationRequest | null>(null)
  const [isVerified, setIsVerified] = useState(false)
  const [requestingVerification, setRequestingVerification] = useState(false)

  const fetchBadges = useCallback(async () => {
    setLoading(true)
    try {
      // Fetch user's badges
      const userRes = await fetch(`/api/user/badges?userId=${session?.user?.id}`)
      if (userRes.ok) {
        const data = await userRes.json()
        setUserBadges(data.badges || [])
      }

      // Fetch all available badges
      const allRes = await fetch('/api/badges')
      if (allRes.ok) {
        const data = await allRes.json()
        setAllBadges(data.data || [])
      }

      const verificationRes = await fetch('/api/profile/verification-request')
      if (verificationRes.ok) {
        const data = await verificationRes.json()
        setVerificationRequest(data.request || null)
        setIsVerified(Boolean(data.isVerified))
      }
    } catch (error) {
      console.error('Failed to fetch badges:', error)
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    void fetchBadges()
  }, [fetchBadges])

  const submitVerificationRequest = async () => {
    try {
      setRequestingVerification(true)
      const res = await fetch('/api/profile/verification-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: 'Please verify my professional identity and profile details.',
        }),
      })

      if (res.ok) {
        await fetchBadges()
      }
    } catch (error) {
      console.error('Failed to submit verification request:', error)
    } finally {
      setRequestingVerification(false)
    }
  }

  const canRequestVerification =
    !isVerified &&
    (!verificationRequest ||
      (verificationRequest.status !== 'PENDING' && verificationRequest.status !== 'REVIEWING'))

  const verificationStatusLabel = isVerified
    ? 'Verified'
    : verificationRequest
      ? verificationRequest.status === 'PENDING'
        ? 'Pending review'
        : verificationRequest.status === 'REVIEWING'
          ? 'Under review'
          : verificationRequest.status === 'DISMISSED'
            ? 'Not approved'
            : 'Approved'
      : 'Not requested'

  const getBadgeIcon = (badgeType: string) => {
    switch (badgeType) {
      case 'VERIFICATION':
        return <CheckCircle className="h-6 w-6" />
      case 'ACHIEVEMENT':
        return <Trophy className="h-6 w-6" />
      case 'SOCIAL_PROOF':
        return <Star className="h-6 w-6" />
      case 'EXPERTISE':
        return <Award className="h-6 w-6" />
      case 'MILESTONE':
        return <Shield className="h-6 w-6" />
      default:
        return <Award className="h-6 w-6" />
    }
  }

  const getBadgeColor = (badgeType: string) => {
    switch (badgeType) {
      case 'VERIFICATION':
        return 'text-[#0a66c2] bg-blue-50 border border-blue-100'
      case 'ACHIEVEMENT':
        return 'text-amber-600 bg-amber-50 border border-amber-100'
      case 'SOCIAL_PROOF':
        return 'text-purple-600 bg-purple-50 border border-purple-100'
      case 'EXPERTISE':
        return 'text-emerald-600 bg-emerald-50 border border-emerald-100'
      case 'MILESTONE':
        return 'text-rose-600 bg-rose-50 border border-rose-100'
      default:
        return 'text-gray-600 bg-gray-50 border border-gray-200'
    }
  }

  const earnedBadgeIds = new Set(userBadges.map((ub) => ub.badge.id))
  const availableBadges = allBadges.filter((badge) => !earnedBadgeIds.has(badge.id))

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ============================================================== */}
      {/* 1. HEADER CARD (LinkedIn-Style White Card)                     */}
      {/* ============================================================== */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 shadow-2xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Badges
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
            Earn badges by completing achievements, building your profile, and engaging with the community.
          </p>
        </div>

        {/* Counts summary: 1 Earned • 8 Available */}
        <div className="mt-4 flex items-center gap-2 text-xs sm:text-sm text-gray-700 font-medium">
          <div className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-[#0a66c2]" />
            <span className="font-semibold text-gray-900">{userBadges.length}</span>
            <span>Earned</span>
          </div>
          <span className="text-gray-300">•</span>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-gray-400" />
            <span className="font-semibold text-gray-900">{availableBadges.length}</span>
            <span>Available</span>
          </div>
        </div>

        {/* Profile verification sub-box */}
        <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50/80 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-gray-900">
                Profile verification
              </p>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                Status:{' '}
                <span
                  className={`font-semibold ${
                    isVerified
                      ? 'text-emerald-700'
                      : verificationRequest?.status === 'PENDING'
                        ? 'text-amber-700'
                        : 'text-gray-800'
                  }`}
                >
                  {verificationStatusLabel}
                </span>
              </p>
            </div>

            {canRequestVerification && (
              <button
                type="button"
                onClick={submitVerificationRequest}
                disabled={requestingVerification}
                className="rounded-full bg-[#0a66c2] px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#004182] transition disabled:opacity-50 self-start sm:self-auto"
              >
                {requestingVerification ? 'Submitting...' : 'Request verification'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. TABS & BADGES CARD                                          */}
      {/* ============================================================== */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-2xs overflow-hidden">
        {/* Tabs Bar with LinkedIn-Style Blue Active Underline */}
        <div className="border-b border-gray-200 px-5 sm:px-6">
          <div className="flex space-x-6 sm:space-x-8">
            <button
              type="button"
              onClick={() => setActiveTab('earned')}
              className={`py-3.5 px-1 border-b-2 text-xs sm:text-sm font-semibold transition-colors ${
                activeTab === 'earned'
                  ? 'border-[#0a66c2] text-[#0a66c2]'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              Earned ({userBadges.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('available')}
              className={`py-3.5 px-1 border-b-2 text-xs sm:text-sm font-semibold transition-colors ${
                activeTab === 'available'
                  ? 'border-[#0a66c2] text-[#0a66c2]'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              Available ({availableBadges.length})
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[#0a66c2]" />
              <p className="mt-3 text-xs sm:text-sm text-gray-500">Loading badges...</p>
            </div>
          ) : (
            <>
              {/* ======================================================== */}
              {/* EARNED TAB CONTENT                                       */}
              {/* ======================================================== */}
              {activeTab === 'earned' && (
                <>
                  {userBadges.length === 0 ? (
                    <div className="text-center py-12 px-4">
                      <div className="h-16 w-16 mx-auto mb-3 rounded-full bg-blue-50 flex items-center justify-center text-[#0a66c2]">
                        <Award className="h-8 w-8" />
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">
                        No badges yet
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                        Start earning badges by completing your profile, connecting with others, and staying active!
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {userBadges.map((userBadge) => (
                        <div
                          key={userBadge.id}
                          className="flex items-start gap-4 p-4 sm:p-5 rounded-xl border border-gray-200 bg-white hover:border-[#0a66c2]/40 hover:shadow-2xs transition"
                        >
                          {/* Badge Icon */}
                          <div className={`p-3 rounded-xl shrink-0 ${getBadgeColor(userBadge.badge.badgeType)}`}>
                            {getBadgeIcon(userBadge.badge.badgeType)}
                          </div>

                          {/* Badge Information in Clean Horizontal Layout */}
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-sm sm:text-base text-gray-900 leading-snug">
                              {userBadge.badge.name}
                            </h3>

                            <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
                              {userBadge.badge.description}
                            </p>

                            {/* Reason badge (e.g. Profile verification approved) */}
                            {userBadge.reason && (
                              <div className="mt-2.5">
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                  <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span>{userBadge.reason}</span>
                                </span>
                              </div>
                            )}

                            {/* Earned date */}
                            <p className="text-xs text-gray-400 mt-2 font-medium">
                              Earned {new Date(userBadge.awardedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ======================================================== */}
              {/* AVAILABLE TAB CONTENT                                    */}
              {/* ======================================================== */}
              {activeTab === 'available' && (
                <>
                  {availableBadges.length === 0 ? (
                    <div className="text-center py-12 px-4">
                      <div className="h-16 w-16 mx-auto mb-3 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                        <Trophy className="h-8 w-8" />
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">
                        All badges earned!
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                        Amazing! You have earned all available badges. Check back soon for new achievements.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {availableBadges.map((badge) => (
                        <div
                          key={badge.id}
                          className="flex items-start gap-4 p-4 sm:p-5 rounded-xl border border-gray-200 bg-white opacity-70 hover:opacity-100 hover:border-gray-300 transition"
                        >
                          {/* Badge Icon */}
                          <div className={`p-3 rounded-xl shrink-0 ${getBadgeColor(badge.badgeType)}`}>
                            {getBadgeIcon(badge.badgeType)}
                          </div>

                          {/* Badge Information */}
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-sm sm:text-base text-gray-900 leading-snug">
                              {badge.name}
                            </h3>

                            <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
                              {badge.description}
                            </p>

                            <p className="text-xs text-gray-500 mt-2">
                              Complete the requirement to earn this badge
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
