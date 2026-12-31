'use client'
/* eslint-disable @next/next/no-img-element */

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Bookmark,
  Users,
  Calendar,
  Newspaper,
  FileText,
  Globe,
  Building2,
} from 'lucide-react'
import { useProfileImages } from '@/contexts/ProfileImagesContext'
import { useStickySidebar } from '@/lib/hooks/useStickySidebar'

export interface CompanyInfo {
  id?: string
  name: string
  logoUrl?: string | null
}

export interface AnalyticsData {
  profileViewers: number
  postImpressions: number
}

interface FeedLeftSidebarProps {
  user: {
    id: string
    name: string | null
    image: string | null
    email: string | null
  }
  profile: {
    headline?: string | null
    location?: string | null
    company?: string | null
    photoUrl?: string | null
    bannerKey?: string | null
    experiences?: Array<{
      title: string
      company: string
      isCurrent: boolean
    }>
  } | null
  companyDetails?: CompanyInfo | null
  analytics?: AnalyticsData
  companyAdminRoles?: Array<{
    company: {
      id: string
      name: string
      logoUrl: string | null
    }
  }>
}

export function FeedLeftSidebar({
  user,
  profile,
  companyDetails,
  analytics,
  companyAdminRoles = [],
}: FeedLeftSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { getPhotoUrl } = useProfileImages()
  const avatarSrc = getPhotoUrl(user.id, user.image || profile?.photoUrl)
  const currentJob = profile?.experiences?.[0]
  const sidebarRef = useStickySidebar<HTMLElement>({ topOffset: 76, bottomOffset: 16 })

  const [analyticsState, setAnalyticsState] = useState<AnalyticsData>({
    profileViewers: analytics?.profileViewers ?? 0,
    postImpressions: analytics?.postImpressions ?? 0,
  })
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState<boolean>(!analytics)

  useEffect(() => {
    if (analytics) {
      setAnalyticsState(analytics)
      setIsLoadingAnalytics(false)
      return
    }

    let isMounted = true
    const loadAnalytics = async () => {
      setIsLoadingAnalytics(true)
      try {
        const [viewsRes, activityRes] = await Promise.all([
          fetch('/api/profile/views?limit=1'),
          fetch('/api/activity/analytics'),
        ])

        let viewsCount = 0
        let impressionsCount = 0

        if (viewsRes.ok) {
          const viewsData = await viewsRes.json()
          viewsCount = viewsData.totalViews ?? 0
        }

        if (activityRes.ok) {
          const activityData = await activityRes.json()
          impressionsCount = activityData.totalImpressions ?? 0
        }

        if (isMounted) {
          setAnalyticsState({
            profileViewers: viewsCount,
            postImpressions: impressionsCount,
          })
        }
      } catch (err) {
        console.error('Failed to load sidebar analytics:', err)
      } finally {
        if (isMounted) {
          setIsLoadingAnalytics(false)
        }
      }
    }

    void loadAnalytics()
    return () => {
      isMounted = false
    }
  }, [analytics])

  return (
    <aside ref={sidebarRef} className="w-full space-y-2.5">
      {/* 1. Main Profile Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
        {/* Cover Banner */}
        <div className="h-16 w-full bg-gradient-to-r from-[#0a66c2] via-[#004182] to-[#0f172a] relative overflow-hidden">
          {profile?.bannerKey && (
            <Image
              src={profile.bannerKey}
              alt="Profile cover banner"
              fill
              className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Profile Details */}
        <div className="px-4 pb-2.5 text-center">
          <div className="-mt-9 flex justify-center">
            <Link
              href="/profile"
              className="group relative h-16 w-16 overflow-hidden rounded-full border-[3px] border-white bg-white shadow-sm"
            >
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  unoptimized
                  alt={user.name || 'User'}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#0A66C2] text-lg font-bold text-white">
                  {user.name?.charAt(0) || 'U'}
                </div>
              )}
            </Link>
          </div>

          <div className="mt-2 flex items-center justify-center gap-1.5">
            <Link
              href="/profile"
              className="text-sm font-semibold text-slate-900 hover:text-[#0A66C2] hover:underline"
            >
              {user.name}
            </Link>
            <ShieldCheck className="h-4 w-4 text-slate-400" />
          </div>

          <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-snug">
            {currentJob
              ? `${currentJob.title}${companyDetails?.name ? ` at ${companyDetails.name}` : ''}`
              : profile?.headline || 'MXLinkin member'}
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            {profile?.location || 'Location not specified'}
          </p>
        </div>

        {/* Actual Company Details Row */}
        {companyDetails ? (
          <div className="border-t border-[#E5E7EB] px-3.5 py-2.5">
            {companyDetails.id ? (
              <Link
                href={`/companies/${companyDetails.id}`}
                className="group flex items-center gap-2 transition hover:text-[#0A66C2]"
              >
                {companyDetails.logoUrl ? (
                  <img
                    src={companyDetails.logoUrl}
                    alt={companyDetails.name}
                    className="h-6 w-6 rounded object-contain border border-slate-200 shrink-0 bg-white"
                  />
                ) : (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                    {companyDetails.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-medium text-slate-700 group-hover:underline truncate">
                  {companyDetails.name}
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                {companyDetails.logoUrl ? (
                  <img
                    src={companyDetails.logoUrl}
                    alt={companyDetails.name}
                    className="h-6 w-6 rounded object-contain border border-slate-200 shrink-0 bg-white"
                  />
                ) : (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                    {companyDetails.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-medium text-slate-700 truncate">
                  {companyDetails.name}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="border-t border-[#E5E7EB] px-3.5 py-2">
            <Link
              href="/profile"
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#0A66C2] transition-colors"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Add current company</span>
            </Link>
          </div>
        )}
      </div>

      {/* 2. Analytics Card – Real Database Data */}
      <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
        <Link
          href="/profile/analytics"
          className="group flex items-center justify-between p-3.5 pb-2 text-xs font-semibold text-slate-900 transition hover:text-[#0A66C2]"
        >
          <span>Analytics</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#0A66C2] transition-colors" />
        </Link>

        <div className="px-3.5 pb-3 pt-0.5 space-y-2">
          <Link
            href="/profile/analytics"
            className="group flex items-center justify-between text-xs transition hover:bg-slate-50 rounded-lg p-1 -mx-1"
          >
            <span className="font-medium text-slate-600 group-hover:text-slate-900">
              Profile viewers
            </span>
            {isLoadingAnalytics ? (
              <span className="h-4 w-7 animate-pulse rounded bg-slate-200" />
            ) : (
              <span className="font-semibold text-[#0A66C2] text-sm">
                {analyticsState.profileViewers.toLocaleString()}
              </span>
            )}
          </Link>

          <Link
            href="/profile/activity"
            className="group flex items-center justify-between text-xs transition hover:bg-slate-50 rounded-lg p-1 -mx-1"
          >
            <span className="font-medium text-slate-600 group-hover:text-slate-900">
              Post impressions
            </span>
            {isLoadingAnalytics ? (
              <span className="h-4 w-7 animate-pulse rounded bg-slate-200" />
            ) : (
              <span className="font-semibold text-[#0A66C2] text-sm">
                {analyticsState.postImpressions.toLocaleString()}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* 3. Premium Promotion Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
        <p className="text-[11px] text-slate-500 leading-tight">
          Reach career heights with Premium
        </p>
        <Link
          href="/premium"
          className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-slate-800 transition hover:text-[#0A66C2] group"
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-amber-500 text-[10px] text-white font-bold leading-none shadow-xs">
            ★
          </span>
          <span className="group-hover:underline truncate">Reactivate Premium: 50% Off</span>
        </Link>
      </div>

      {/* Show More / Expand Button */}
      <div className="text-center pt-0.5">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0A66C2] transition-colors py-1 px-3 rounded-full hover:bg-white"
        >
          <span>{isExpanded ? 'Show less' : 'Show more'}</span>
          {isExpanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Expandable Sidebar Sections */}
      {isExpanded && (
        <div className="space-y-2.5 animate-in fade-in duration-200">
          {/* My Pages Section */}
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-800">
                My pages ({companyAdminRoles.length})
              </h4>
              <Link
                href="/companies"
                className="text-xs font-semibold text-[#0A66C2] hover:underline"
              >
                Manage
              </Link>
            </div>
            {companyAdminRoles.length > 0 ? (
              <div className="space-y-1.5">
                {companyAdminRoles.map((adminRole) => (
                  <Link
                    key={adminRole.company.id}
                    href={`/companies/${adminRole.company.id}`}
                    className="group flex items-center gap-2 py-1 text-xs text-slate-700 transition hover:text-[#0A66C2]"
                  >
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-[10px]">
                      <Building2 className="h-3 w-3 text-slate-500" />
                    </div>
                    <span className="truncate font-medium group-hover:underline">
                      {adminRole.company.name}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No managed pages yet.</p>
            )}
          </div>

          {/* Activity Section */}
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
            <Link
              href="/profile/activity"
              className="flex items-center justify-between text-xs font-semibold text-slate-800 transition hover:text-[#0A66C2]"
            >
              <span>Activity</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>
            <p className="mt-1 text-[11px] text-slate-400">
              Posts, comments and reactions you shared
            </p>
          </div>

          {/* Secondary Shortcuts Card */}
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
            <div className="space-y-1">
              <Link
                href="/profile/saved"
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2]"
              >
                <Bookmark className="h-4 w-4 text-slate-500" />
                <span>Saved items</span>
              </Link>

              <Link
                href="/groups"
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2]"
              >
                <Users className="h-4 w-4 text-slate-500" />
                <span>Groups</span>
              </Link>

              <Link
                href="/communities"
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2]"
              >
                <Globe className="h-4 w-4 text-slate-500" />
                <span>Communities</span>
              </Link>

              <Link
                href="/newsletters"
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2]"
              >
                <Newspaper className="h-4 w-4 text-slate-500" />
                <span>Newsletters</span>
              </Link>

              <Link
                href="/events"
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2]"
              >
                <Calendar className="h-4 w-4 text-slate-500" />
                <span>Events</span>
              </Link>

              <Link
                href="/pulse"
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2]"
              >
                <FileText className="h-4 w-4 text-slate-500" />
                <span>Pulse</span>
              </Link>
            </div>

            <div className="mt-2 border-t border-[#E5E7EB] pt-2 text-center">
              <Link
                href="/network"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A66C2] hover:underline"
              >
                <span>Discover more</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
