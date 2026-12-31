'use client'
/* eslint-disable @next/next/no-img-element */

import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Users, TrendingUp, Lightbulb, Flame } from 'lucide-react'

export function Sidebar() {
  const { data: session } = useSession()

  return (
    <aside className="hidden w-64 shrink-0 lg:block xl:w-72">
      <div className="space-y-4">
        {/* Profile dropdown */}
        {session?.user && (
          <Link href="/profile">
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs cursor-pointer transition hover:shadow-sm">
              <div className="mb-3 h-12 w-12 overflow-hidden rounded-full bg-gray-200 ring-2 ring-[#0a66c2]/20">
                {session.user.image ? (
                  <img src={session.user.image} alt="Profile" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#0a66c2] text-sm font-semibold text-white">
                    {session.user.name ? session.user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0a66c2]">Profile</p>
              <h3 className="mt-1 text-base font-semibold text-gray-900 truncate">{session.user.name}</h3>
              <p className="mt-0.5 text-xs text-gray-500 truncate">{session.user.email}</p>
            </div>
          </Link>
        )}

        {/* Sidebar Links */}
        <nav className="bg-white rounded-xl border border-gray-200 p-3 shadow-xs">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">Workspace</p>
          <div className="space-y-1">
            <Link href="/trending" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Flame className="h-4 w-4 text-orange-500" />
              <span className="font-medium">Trending Analytics</span>
            </Link>
            <Link href="/profile/saved" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <span>Saved</span>
            </Link>
            <Link href="/network" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Users className="h-4 w-4 text-emerald-600" />
              <span>People You Know</span>
            </Link>
            <Link href="/learning" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              <span>Learning</span>
            </Link>
            <Link href="/calls" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Users className="h-4 w-4 text-indigo-500" />
              <span>Calls</span>
            </Link>
            <a href="/streams" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Flame className="h-4 w-4 text-red-500" />
              <span>Live Streams</span>
            </a>
            <Link href="/media-library" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              <span>Media Library</span>
            </Link>
            <Link href="/resume-builder" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Lightbulb className="h-4 w-4 text-teal-500" />
              <span>Resume Builder</span>
            </Link>
            <Link href="/privacy-center" className="flex items-center space-x-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 hover:text-gray-900">
              <Users className="h-4 w-4 text-gray-500" />
              <span>Privacy Center</span>
            </Link>
          </div>
        </nav>

        {/* Premium Banner */}
        <div className="rounded-[2rem] border border-[#ead8a9] bg-[linear-gradient(145deg,rgba(254,249,195,0.92),rgba(255,237,213,0.94))] p-5 shadow-[0_24px_50px_rgba(146,64,14,0.12)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-700">Premium</p>
          <h4 className="mt-2 text-sm font-semibold text-gray-900">Unlock Premium</h4>
          <p className="mb-4 mt-2 text-xs leading-5 text-gray-600">Get access to advanced insights, priority messaging, and creator-grade tools.</p>
          <button className="w-full rounded-full bg-gray-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800">
            Upgrade
          </button>
        </div>
      </div>
    </aside>
  )
}
