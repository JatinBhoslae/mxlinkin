'use client'

import Link from 'next/link'
import Image from 'next/image'
import {
  Settings2,
  LineChart,
  ClipboardList,
  PlusCircle,
  Building2,
  MapPin,
  ChevronRight,
} from 'lucide-react'

export interface JobsUserProfile {
  id: string
  name: string | null
  email: string | null
  image: string | null
  headline: string | null
  company: string | null
  companyLogo?: string | null
  location: string | null
  bannerUrl?: string | null
}

export interface JobsUserStats {
  connections?: number
  profileViews?: number
  postImpressions?: number
  savedJobsCount?: number
  appliedJobsCount?: number
}

interface JobsLeftSidebarProps {
  user?: JobsUserProfile | null
  stats?: JobsUserStats
}

export function JobsLeftSidebar({ user }: JobsLeftSidebarProps) {
  const getInitials = (name?: string | null) => {
    if (!name) return 'U'
    return name
      .split(' ')
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }

  return (
    <aside className="w-full space-y-4">
      {/* 1. User Profile Card - Entire Card is Clickable and Navigates to Profile */}
      {user ? (
        <Link
          href="/profile"
          className="group block overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs transition-all duration-200 hover:border-[#0A66C2]/50 hover:shadow-md cursor-pointer"
        >
          {/* Cover / Banner */}
          <div className="relative h-16 w-full overflow-hidden bg-gradient-to-r from-[#0A66C2] via-[#004182] to-[#0A66C2]/90">
            {user.bannerUrl && (
              <Image
                src={user.bannerUrl}
                alt="Profile cover banner"
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            )}
          </div>

          {/* Profile details */}
          <div className="relative px-4 pb-4 pt-0">
            {/* Avatar overlapping banner */}
            <div className="-mt-9 mb-3">
              <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-sm ring-1 ring-slate-200">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || 'User Profile'}
                    width={64}
                    height={64}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-200 text-lg font-bold text-slate-700">
                    {getInitials(user.name)}
                  </div>
                )}
              </div>
            </div>

            {/* Full Name */}
            <span className="block font-semibold text-slate-900 text-base leading-snug group-hover:text-[#0A66C2] group-hover:underline">
              {user.name || 'MXLinkin Member'}
            </span>

            {/* Headline */}
            {user.headline && (
              <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {user.headline}
              </p>
            )}

            {/* Location */}
            {user.location && (
              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{user.location}</span>
              </div>
            )}

            {/* Current Company */}
            {user.company && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                {user.companyLogo ? (
                  <Image
                    src={user.companyLogo}
                    alt={user.company}
                    width={16}
                    height={16}
                    className="h-4 w-4 rounded-xs object-contain shrink-0"
                  />
                ) : (
                  <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                )}
                <span className="truncate">{user.company}</span>
              </div>
            )}
          </div>
        </Link>
      ) : (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs text-center">
          <p className="text-sm font-medium text-slate-800">
            Sign in to access your profile and personalized opportunities
          </p>
          <Link
            href="/auth/signin"
            className="mt-3 inline-block rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition"
          >
            Sign In
          </Link>
        </div>
      )}

      {/* 2. Job Navigation Card - Only Preferences, Job Tracker, My Career Insights, and Post a Free Job */}
      <nav className="rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-xs">

        <div className="space-y-1">
          {/* Preferences */}
          <Link
            href="/jobs/preferences"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0A66C2] transition"
          >
            <div className="flex items-center gap-2.5">
              <Settings2 className="h-4 w-4 text-slate-500" />
              <span>Preferences</span>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </Link>

          {/* Job Tracker */}
          <Link
            href="/applications"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0A66C2] transition"
          >
            <div className="flex items-center gap-2.5">
              <ClipboardList className="h-4 w-4 text-slate-500" />
              <span>Job Tracker</span>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </Link>

          {/* My Career Insights */}
          <Link
            href="/salary"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0A66C2] transition"
          >
            <div className="flex items-center gap-2.5">
              <LineChart className="h-4 w-4 text-slate-500" />
              <span>My Career Insights</span>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </Link>
        </div>

        {/* Post a Free Job Button */}
        <div className="mt-3 pt-3 border-t border-slate-100">
          <Link
            href="/jobs/post"
            className="flex items-center justify-center gap-2 rounded-lg border border-[#0A66C2] bg-white px-3 py-2 text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/50 transition shadow-2xs"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Post a Free Job</span>
          </Link>
        </div>
      </nav>
    </aside>
  )
}
