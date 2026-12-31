'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { UserPlus, Check, ArrowRight, ShieldCheck } from 'lucide-react'

export interface RecommendedCandidate {
  id: string
  name: string | null
  image: string | null
  headline?: string | null
  location?: string | null
  followersCount?: number
  mutualConnections?: number
}

interface RecommendedForYouProps {
  candidates?: RecommendedCandidate[]
}

export function RecommendedForYou({ candidates = [] }: RecommendedForYouProps) {
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({})
  const [expanded, setExpanded] = useState(false)
  const [submittingMap, setSubmittingMap] = useState<Record<string, boolean>>({})

  if (!candidates || candidates.length === 0) return null

  const displayedCandidates = expanded ? candidates.slice(0, 6) : candidates.slice(0, 3)

  const handleFollow = async (userId: string) => {
    const isCurrentlyFollowing = Boolean(followingMap[userId])
    setFollowingMap((prev) => ({ ...prev, [userId]: !isCurrentlyFollowing }))
    setSubmittingMap((prev) => ({ ...prev, [userId]: true }))

    try {
      if (!isCurrentlyFollowing) {
        await fetch('/api/network/follow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ followeeId: userId }),
        })
      } else {
        await fetch(`/api/users/${userId}/unfollow`, {
          method: 'POST',
        })
      }
    } catch (err) {
      console.error('Follow action failed:', err)
      setFollowingMap((prev) => ({ ...prev, [userId]: isCurrentlyFollowing }))
    } finally {
      setSubmittingMap((prev) => ({ ...prev, [userId]: false }))
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900 leading-tight mb-3">
        Recommended for you
      </h3>

      <div className="divide-y divide-[#E5E7EB]">
        {displayedCandidates.map((candidate) => {
          const isFollowing = Boolean(followingMap[candidate.id])
          const isSubmitting = Boolean(submittingMap[candidate.id])

          return (
            <div
              key={candidate.id}
              className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <Link
                  href={`/profile/${candidate.id}`}
                  className="relative h-12 w-12 rounded-full overflow-hidden border border-slate-200 bg-white shrink-0"
                >
                  {candidate.image ? (
                    <Image
                      src={candidate.image}
                      alt={candidate.name || 'User'}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#0A66C2] flex items-center justify-center text-white font-semibold text-sm">
                      {candidate.name?.charAt(0) || 'U'}
                    </div>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link
                      href={`/profile/${candidate.id}`}
                      className="font-semibold text-slate-900 text-xs hover:text-[#0A66C2] hover:underline"
                    >
                      {candidate.name}
                    </Link>
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </div>

                  <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-snug">
                    {candidate.headline || 'Software Engineer | Community Builder'}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Followed by {candidate.followersCount || 7} connections
                  </p>
                </div>
              </div>

              {/* Follow Button */}
              <div className="shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => void handleFollow(candidate.id)}
                  disabled={isSubmitting}
                  className={`flex items-center justify-center gap-1 rounded-full py-1 px-3.5 text-xs font-semibold transition ${
                    isFollowing
                      ? 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      : 'border border-[#0A66C2] text-[#0A66C2] hover:bg-blue-50/70 hover:border-[#004182]'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-slate-600" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 border-t border-[#E5E7EB] pt-2.5 text-center">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#0A66C2] transition-colors"
        >
          <span>{expanded ? 'Show less' : 'Show more'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
