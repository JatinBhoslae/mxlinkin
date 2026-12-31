'use client'
/* eslint-disable @next/next/no-img-element, @typescript-eslint/no-explicit-any */

import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { useState, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import {
  Menu,
  X,
  Home,
  Users,
  Briefcase,
  MessageCircleMore,
  Bell,
  ChevronDown,
  Lightbulb,
  BookOpen,
  LogOut,
  BarChart3,
} from 'lucide-react'
import { SearchBar } from '@/components/SearchBar'
import { useProfileImages } from '@/contexts/ProfileImagesContext'
import { PremiumIcon } from '@/components/PremiumIcon'

const publicNavLinks = [
  { href: '/search/people', label: 'People', icon: Users },
  { href: '/network/interests', label: 'Interests', icon: Lightbulb },
  { href: '/jobs', label: 'Jobs', icon: Briefcase },
]

const mainNavLinks = [
  { href: '/feed', label: 'Home', icon: Home },
  { href: '/network', label: 'My Network', icon: Users },
  { href: '/jobs', label: 'Jobs', icon: Briefcase },
  { href: '/messaging', label: 'Messaging', icon: MessageCircleMore },
]

const myAppsLinks = [
  { href: '/sales', label: 'Sell', description: 'Grow relationships and revenue', icon: BarChart3 },
  { href: '/communities', label: 'Groups', description: 'Communities and shared interests', icon: Users },
  { href: '/companies', label: 'Companies', description: 'Find and manage company pages', icon: Briefcase },
  { href: '/learning', label: 'Learning', description: 'Courses and certificates', icon: BookOpen },
  { href: '/analytics', label: 'Talent Insights', description: 'Track your professional activity', icon: BarChart3 },
]

const exploreBusinessLinks = [
  { href: '/jobs', label: 'Hire on MXLinkin', description: 'Find and attract qualified talent', icon: Briefcase },
  { href: '/sales', label: 'Sell with MXLinkin', description: 'Unlock sales opportunities', icon: BarChart3 },
  { href: '/jobs/post', label: 'Post a Job for Free', description: 'Get qualified applicants quickly', icon: Briefcase },
  { href: '/premium', label: 'Get started with Premium', description: 'Expand and leverage your network', icon: PremiumIcon },
  { href: '/learning', label: 'Learn with MXLinkin', description: 'Build skills across your organization', icon: BookOpen },
  { href: '/settings/account', label: 'Admin Center', description: 'Manage account and billing details', icon: Users },
]

const advertiseLinks = [
  { href: '/jobs/post', label: 'Sponsored Jobs', description: 'Promote openings to qualified candidates', icon: Briefcase },
  { href: '/content', label: 'Sponsored Content', description: 'Share updates with professional audiences', icon: BookOpen },
  { href: '/messaging', label: 'InMail Campaigns', description: 'Reach prospects directly in their inbox', icon: MessageCircleMore },
  { href: '/sales', label: 'Lead Gen Forms', description: 'Capture interested leads in one click', icon: Users },
]

function UserAvatar({
  image,
  name,
  sizeClassName,
}: {
  image?: string | null
  name?: string | null
  sizeClassName: string
}) {
  if (image) {
    return <img src={image} alt={name || 'Profile'} className={`${sizeClassName} rounded-full object-cover`} />
  }

  return (
    <div className={`${sizeClassName} flex items-center justify-center rounded-full bg-[#0a66c2] text-sm font-bold text-white`}>
      {(name || 'U').charAt(0).toUpperCase()}
    </div>
  )
}

// QA remediation (Header): notification unread count refresh.
export function Header() {
  const { data: session } = useSession()
  const { getPhotoUrl } = useProfileImages()
  // Always render the globally-synced avatar (updates instantly after upload, in any tab)
  const syncedAvatar = session?.user?.id
    ? getPhotoUrl(session.user.id, session.user.image)
    : session?.user?.image ?? null
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const [showBusinessMenu, setShowBusinessMenu] = useState(false)
  const [showAdvertiseMenu, setShowAdvertiseMenu] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadMessageCount, setUnreadMessageCount] = useState(0)

  const accountMenuRef = useRef<HTMLDivElement>(null)
  const businessMenuRef = useRef<HTMLDivElement>(null)
  const advertiseMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setShowAccountMenu(false)
      }
      if (businessMenuRef.current && !businessMenuRef.current.contains(target)) {
        setShowBusinessMenu(false)
      }
      if (advertiseMenuRef.current && !advertiseMenuRef.current.contains(target)) {
        setShowAdvertiseMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (!session?.user?.id) {
      setUnreadMessageCount(0)
      return
    }

    const fetchUnreadMessages = async () => {
      try {
        const response = await fetch('/api/conversations')
        if (!response.ok) return

        const data = await response.json()
        const convos: any[] = data.conversations || []
        const totalUnread = convos.reduce(
          (sum, conversation) => sum + (conversation.unreadCount || 0),
          0,
        )
        setUnreadMessageCount(totalUnread)
      } catch (error) {
        console.error('Failed to fetch unread messages:', error)
      }
    }

    void fetchUnreadMessages()
    // Poll for new messages every 30 seconds
    const interval = setInterval(() => void fetchUnreadMessages(), 30000)
    return () => clearInterval(interval)
  }, [session?.user?.id])

  useEffect(() => {
    if (!session?.user?.id) {
      setUnreadCount(0)
      return
    }

    const fetchUnreadCount = async () => {
      try {
        const response = await fetch('/api/notifications?limit=1&unreadOnly=true')
        if (!response.ok) throw new Error('Failed to fetch unread notifications')
        const data = await response.json()
        setUnreadCount(data.unreadCount || 0)
      } catch (error) {
        console.error('Failed to fetch unread notifications:', error)
      }
    }

    void fetchUnreadCount()
    const interval = setInterval(() => void fetchUnreadCount(), 60000)
    const refresh = () => void fetchUnreadCount()
    window.addEventListener('notifications:changed', refresh)
    return () => { clearInterval(interval); window.removeEventListener('notifications:changed', refresh) }
  }, [session?.user?.id])

  const isHomeActive = pathname === '/feed' || pathname === '/'
  const isNetworkActive = Boolean(
    pathname &&
      (
        (pathname.startsWith('/network') && !pathname.startsWith('/network/interests')) ||
        pathname.startsWith('/groups') ||
        pathname.startsWith('/events') ||
        pathname.startsWith('/pages') ||
        pathname.startsWith('/newsletters') ||
        pathname.startsWith('/profile/badges')
      )
  )
  const isJobsActive = pathname?.startsWith('/jobs')
  const isMessagingActive = pathname?.startsWith('/messaging') || pathname?.startsWith('/messages')
  const isNotificationsActive = pathname?.startsWith('/notifications')

  if (!session?.user) {
    return (
      <header className="sticky top-0 z-50">
        <div className="platform-surface relative overflow-visible border-b border-[#ece7dd] bg-white/90 backdrop-blur-md">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* 1. MXLinkin Logo – On the left */}
            <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
              <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#0a66c2] text-sm font-bold tracking-tight text-white shadow-sm transition-transform group-hover:scale-105">
                MX
              </span>
              <span className="text-xl font-bold tracking-tight text-[#0a66c2]">
                MXLinkin
              </span>
            </Link>

            {/* 2, 3, 4. People, Interests, Jobs – Desktop & Tablet Horizontal Nav */}
            <nav className="hidden md:flex items-center justify-center gap-1 lg:gap-3">
              {publicNavLinks.map(({ href, label, icon: Icon }) => {
                const isActive = pathname === href || (href !== '/' && pathname?.startsWith(href))
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`group relative flex min-w-[64px] flex-col items-center rounded-xl px-3 py-1 text-xs font-semibold transition lg:min-w-[76px] lg:rounded-2xl lg:px-4 lg:py-1.5 ${
                      isActive
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-5 w-5 transition-colors ${isActive ? 'text-[#0a66c2]' : 'text-slate-500 group-hover:text-[#0a66c2]'}`} />
                    <span className="mt-1 whitespace-nowrap">{label}</span>
                  </Link>
                )
              })}
            </nav>

            {/* 5, 6. Join Now & Sign In (Visible on all screens) + Mobile Hamburger */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <Link
                href="/auth/signup"
                className="rounded-full border border-[#0a66c2] bg-white text-[#0a66c2] px-5 py-1.5 text-sm font-semibold hover:bg-blue-50/70 transition-colors"
              >
                Join Now
              </Link>
              <Link
                href="/auth/signin"
                className="rounded-full bg-[#0a66c2] text-white px-5 py-1.5 text-sm font-semibold hover:bg-[#004182] transition-colors shadow-sm"
              >
                Sign In
              </Link>

              {/* Mobile hamburger menu button for People, Interests, Jobs */}
              <button
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="platform-button-secondary inline-flex h-10 w-10 items-center justify-center rounded-xl md:hidden"
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile menu dropdown for People, Interests, Jobs */}
          {mobileMenuOpen ? (
            <div className="border-t border-[#ece7dd] px-4 py-3 md:hidden">
              <nav className="grid gap-2">
                {publicNavLinks.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href || (href !== '/' && pathname?.startsWith(href))
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`platform-panel-muted flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-blue-50/70 text-[#0a66c2]'
                          : 'text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-5 w-5 text-[#0a66c2]" />
                      <span>{label}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>
          ) : null}
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1360px] px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
          {/* 1. Left Section – Logo and Search Bar */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* MXLinkin Logo */}
            <Link href="/" className="group flex shrink-0 items-center gap-2">
              <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#0a66c2] text-[10px] font-black tracking-[0.18em] text-white transition-transform group-hover:scale-105 xl:h-10 xl:w-10 xl:rounded-xl">
                MX
              </span>
              <span className="hidden text-xl font-bold tracking-tight text-[#0a66c2] sm:inline">
                MXLinkin
              </span>
            </Link>

            {/* Search Bar */}
            <div className="hidden sm:block w-44 md:w-52 lg:w-64">
              <SearchBar
                placeholder="Search people, posts, jobs"
                inputClassName="h-9 w-full rounded-full border border-[#D1D5DB] bg-[#EDF3F8]/50 pl-9 pr-7 text-xs sm:text-sm text-slate-900 placeholder:text-[#526477] focus:bg-white focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2] transition-colors"
                iconClassName="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526477]"
              />
            </div>
          </div>

          {/* 2. Center Section – Main Navigation */}
          <nav className="hidden h-full md:flex items-center justify-center gap-0 lg:gap-1">
            {/* Home */}
            <Link
              href="/feed"
              className={`group relative flex h-full min-w-[60px] lg:min-w-[70px] flex-col items-center justify-center px-1.5 lg:px-3 text-center transition-colors border-b-2 ${
                isHomeActive
                  ? 'border-[#0A66C2] text-[#191919]'
                  : 'border-transparent text-[#526477] hover:text-[#191919]'
              }`}
            >
              <Home className="h-[22px] w-[22px]" />
              <span className="mt-1 text-[12px] font-medium leading-none">Home</span>
            </Link>

            {/* My Network */}
            <Link
              href="/network"
              className={`group relative flex h-full min-w-[60px] lg:min-w-[70px] flex-col items-center justify-center px-1.5 lg:px-3 text-center transition-colors border-b-2 ${
                isNetworkActive
                  ? 'border-[#0A66C2] text-[#191919]'
                  : 'border-transparent text-[#526477] hover:text-[#191919]'
              }`}
            >
              <Users className="h-[22px] w-[22px]" />
              <span className="mt-1 text-[12px] font-medium leading-none whitespace-nowrap">My Network</span>
            </Link>

            {/* Jobs */}
            <Link
              href="/jobs"
              className={`group relative flex h-full min-w-[60px] lg:min-w-[70px] flex-col items-center justify-center px-1.5 lg:px-3 text-center transition-colors border-b-2 ${
                isJobsActive
                  ? 'border-[#0A66C2] text-[#191919]'
                  : 'border-transparent text-[#526477] hover:text-[#191919]'
              }`}
            >
              <Briefcase className="h-[22px] w-[22px]" />
              <span className="mt-1 text-[12px] font-medium leading-none">Jobs</span>
            </Link>

            {/* Messaging */}
            <div className="relative h-full flex items-center">
              <Link
                href="/messaging"
                className={`group relative flex h-full min-w-[60px] lg:min-w-[70px] flex-col items-center justify-center px-1.5 lg:px-3 text-center transition-colors border-b-2 ${
                  isMessagingActive
                    ? 'border-[#0A66C2] text-[#191919]'
                    : 'border-transparent text-[#526477] hover:text-[#191919]'
                }`}
              >
                <div className="relative">
                  <MessageCircleMore className="h-[22px] w-[22px]" fill="currentColor" fillOpacity={isMessagingActive ? 0.16 : 0.05} />
                  {unreadMessageCount > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                      {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                    </span>
                  ) : null}
                </div>
                <span className="mt-1 text-[12px] font-medium leading-none">Messaging</span>
              </Link>
            </div>

            {/* Notifications */}
            <div className="relative h-full flex items-center">
              <Link
                href="/notifications"
                className={`group relative flex h-full min-w-[60px] lg:min-w-[70px] flex-col items-center justify-center px-1.5 lg:px-3 text-center transition-colors border-b-2 ${
                  isNotificationsActive
                    ? 'border-[#0A66C2] text-[#191919]'
                    : 'border-transparent text-[#526477] hover:text-[#191919]'
                }`}
                aria-label="Notifications"
                aria-current={isNotificationsActive ? 'page' : undefined}
                title="Notifications"
              >
                <div className="relative">
                  <Bell className="h-[22px] w-[22px]" />
                  {unreadCount > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  ) : null}
                </div>
                <span className="mt-1 text-[12px] font-medium leading-none">Notifications</span>
              </Link>
            </div>

            {/* Profile */}
            <div className="relative h-full flex items-center" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setShowAccountMenu((prev) => !prev)}
                className={`group relative flex h-full min-w-[60px] flex-col items-center justify-center px-2 text-center transition-colors border-b-2 ${
                  showAccountMenu
                    ? 'border-[#0A66C2] text-[#191919]'
                    : 'border-transparent text-[#526477] hover:text-[#191919]'
                }`}
                title="Account menu"
                aria-expanded={showAccountMenu}
                aria-controls="profile-account-menu"
                aria-label="Me, open account menu"
              >
                <UserAvatar image={syncedAvatar} name={session.user.name} sizeClassName="h-6 w-6" />
                <span className="mt-1 flex items-center gap-0.5 text-[12px] font-medium leading-none">
                  Me
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-200 ${
                      showAccountMenu ? 'rotate-180 text-[#0A66C2]' : ''
                    }`}
                  />
                </span>
              </button>

              {/* Profile Dropdown */}
              {showAccountMenu ? (
                <div
                  id="profile-account-menu"
                  aria-label="Profile menu"
                  className="absolute right-0 top-full z-[90] mt-1 max-h-[calc(100vh-5rem)] w-[300px] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-lg border border-[#D6D6D6] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
                >
                  <div className="border-b border-[#E5E5E5] px-4 py-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar image={syncedAvatar} name={session.user.name} sizeClassName="h-12 w-12" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold leading-5 text-[#191919]">{session.user.name}</p>
                        <p className="mt-0.5 truncate text-xs text-[#666666]">{session.user.email}</p>
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setShowAccountMenu(false)}
                      className="mt-3 block w-full rounded-full border border-[#0A66C2] py-1 text-center text-sm font-semibold leading-5 text-[#0A66C2] transition-colors hover:bg-[#E8F3FF]"
                    >
                      View profile
                    </Link>
                  </div>

                  <div className="border-b border-[#E5E5E5] px-2 py-2">
                    <p className="px-3 py-1 text-sm font-semibold text-[#191919]">Account</p>
                    <div className="text-sm text-[#191919]">
                      <Link href="/premium" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Premium features</Link>
                      <Link href="/settings/privacy" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Settings & Privacy</Link>
                      <Link href="/settings/language" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Language</Link>
                      <Link href="/help" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Help</Link>
                    </div>
                  </div>

                  <div className="border-b border-[#E5E5E5] px-2 py-2">
                    <p className="px-3 py-1 text-sm font-semibold text-[#191919]">Manage</p>
                    <div className="text-sm text-[#191919]">
                      <Link href="/profile/activity" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Posts & Activity</Link>
                      {/* <Link href="/calls" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Calls</Link> */}
                      <Link href="/events" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Events</Link>
                      <Link href="/media-library" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Media Library</Link>
                      <Link href="/resume-builder" onClick={() => setShowAccountMenu(false)} className="block px-3 py-2 transition-colors hover:bg-[#F3F2EF]">Resume Builder</Link>
                    </div>
                  </div>

                  <div className="px-2 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountMenu(false)
                        signOut({ callbackUrl: '/search/people' })
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#191919] transition-colors hover:bg-[#F3F2EF]"
                    >
                      <LogOut className="h-4 w-4 text-[#666666]" />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </nav>

          {/* 3. Right Section – Business, Advertise and Profile */}
          <div className="flex shrink-0 items-center gap-2 lg:gap-3">
            {/* Vertical divider */}
            <div className="hidden h-7 border-r border-[#E5E7EB] md:block" />

            {/* For Business dropdown – styled like the center nav items */}
            <div className="relative hidden h-full md:block" ref={businessMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setShowBusinessMenu((prev) => !prev)
                  setShowAdvertiseMenu(false)
                }}
                className={`group relative flex h-full min-w-[55px] lg:min-w-[64px] flex-col items-center justify-center px-1.5 lg:px-2.5 text-center transition-colors border-b-2 ${
                  showBusinessMenu
                    ? 'border-[#0A66C2] text-[#191919]'
                    : 'border-transparent text-[#526477] hover:text-[#191919]'
                }`}
                aria-expanded={showBusinessMenu}
                aria-label="For Business"
              >
                {/* Dotted 3x3 grid icon, like LinkedIn */}
                <span className="grid grid-cols-3 gap-[2.5px]" aria-hidden="true">
                  {Array.from({ length: 9 }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-[4px] w-[4px] rounded-full transition-colors ${
                        showBusinessMenu ? 'bg-[#0A66C2]' : 'bg-[#526477] group-hover:bg-[#191919]'
                      }`}
                    />
                  ))}
                </span>
                <span className="mt-1 flex items-center text-[12px] font-medium leading-none whitespace-nowrap">
                  For Business
                  <ChevronDown
                    size={11}
                    className={`ml-0.5 transition-transform duration-200 ${
                      showBusinessMenu ? 'rotate-180 text-[#0A66C2]' : 'text-[#526477] group-hover:text-[#191919]'
                    }`}
                  />
                </span>
              </button>
              {showBusinessMenu ? (
                <div
                  id="for-business-menu"
                  className="absolute right-0 top-full z-[80] mt-2 grid max-h-[calc(100vh-6rem)] w-[620px] max-w-[calc(100vw-2rem)] grid-cols-[0.44fr_0.56fr] overflow-y-auto rounded-lg border border-[#D6D6D6] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
                >
                  <section className="border-r border-[#E5E5E5] px-4 py-5">
                    <h2 className="mb-3 text-sm font-semibold text-[#191919]">My Apps</h2>
                    <div className="space-y-1">
                      {myAppsLinks.map(({ href, label, icon: Icon }) => (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setShowBusinessMenu(false)}
                          className="flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-[#F3F6F8]"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F3FF] text-[#0A66C2]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="text-sm font-semibold text-[#191919]">{label}</span>
                        </Link>
                      ))}
                    </div>
                  </section>

                  <section className="px-5 py-5">
                    <h2 className="mb-2 text-sm font-semibold text-[#191919]">Explore more for business</h2>
                    <div>
                      {exploreBusinessLinks.map(({ href, label, description }) => (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setShowBusinessMenu(false)}
                          className="block rounded-md px-2 py-2 transition-colors hover:bg-[#F3F6F8]"
                        >
                          <span className="block text-sm font-semibold text-[#191919]">{label}</span>
                          <span className="mt-0.5 block text-xs leading-4 text-[#666666]">{description}</span>
                        </Link>
                      ))}

                      <Link
                        href="/network/interests"
                        onClick={() => setShowBusinessMenu(false)}
                        className="block rounded-md px-2 py-2 transition-colors hover:bg-[#F3F6F8]"
                      >
                        <span className="block text-sm font-semibold text-[#191919]">Interests</span>
                        <span className="mt-0.5 block text-xs leading-4 text-[#666666]">Discover topics that matter to you</span>
                      </Link>

                      <div className="mt-2" ref={advertiseMenuRef}>
                        <button
                          type="button"
                          onClick={() => setShowAdvertiseMenu((prev) => !prev)}
                          className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-[#F3F6F8]"
                          aria-expanded={showAdvertiseMenu}
                        >
                          <span>
                            <span className="block text-sm font-semibold text-[#191919]">Advertise</span>
                            <span className="mt-0.5 block text-xs leading-4 text-[#666666]">Acquire customers and grow your business</span>
                          </span>
                          <ChevronDown size={14} className={`text-[#666666] ${showAdvertiseMenu ? 'rotate-180' : ''}`} />
                        </button>
                        {showAdvertiseMenu ? (
                          <div className="mt-1 rounded-md bg-[#F8FAFC] px-2 py-1">
                            {advertiseLinks.map(({ href, label, icon: Icon }) => (
                              <Link
                                key={href}
                                href={href}
                                onClick={() => {
                                  setShowAdvertiseMenu(false)
                                  setShowBusinessMenu(false)
                                }}
                                className="flex items-center gap-2 rounded-md px-2 py-2 text-xs font-semibold text-[#191919] hover:bg-white"
                              >
                                <Icon className="h-3.5 w-3.5 text-[#0A66C2]" />
                                {label}
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 border-t border-[#E5E5E5] pt-3">
                      {/* QA: directory navigation, not just company creation. */}
                      <Link href="/companies" onClick={()=>setShowBusinessMenu(false)} className="block rounded-md px-2 py-2 text-sm font-semibold hover:bg-[#F3F6F8]">Browse company pages</Link>
                      <Link
                        href="/companies/create"
                        onClick={() => setShowBusinessMenu(false)}
                        className="block rounded-md px-2 py-2 text-sm font-semibold text-[#191919] hover:bg-[#F3F6F8]"
                      >
                        Create a Company Page +
                      </Link>
                    </div>
                  </section>
                </div>
              ) : null}
            </div>

            {/* Try Premium */}
            <Link
              href="/premium"
              className={`group relative flex h-full min-w-[82px] flex-col items-center justify-center px-2 text-center transition-colors lg:min-w-[96px] ${
                pathname?.startsWith('/premium')
                  ? 'text-[#191919]'
                  : 'text-[#526477] hover:text-[#191919]'
              }`}
              aria-label="Try Premium"
            >
              <span className="flex h-[22px] items-center justify-center">
                <PremiumIcon className="h-[22px] w-[22px]" />
              </span>
              <span className="mt-1 whitespace-nowrap text-[12px] font-medium leading-none">
                Try Premium
              </span>
            </Link>

            {/* Mobile hamburger menu button */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#526477] hover:bg-[#F3F6F8] hover:text-[#191919] md:hidden"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen ? (
          <div className="border-t border-[#E5E7EB] bg-white px-2 py-3 md:hidden">
            {/* Mobile Search */}
            <div className="mb-3 sm:hidden">
              <SearchBar
                placeholder="Search people, posts, jobs"
                inputClassName="h-9 w-full rounded-md border border-[#D1D5DB] bg-[#EDF3F8]/50 pl-9 pr-7 text-xs text-slate-900 placeholder:text-[#526477] focus:bg-white focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2] transition-colors"
                iconClassName="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526477]"
              />
            </div>

            <nav className="grid gap-1">
              {mainNavLinks.map(({ href, label, icon: Icon }) => {
                const isActive =
                  href === '/feed'
                    ? isHomeActive
                    : href === '/network'
                      ? isNetworkActive
                      : href === '/jobs'
                        ? isJobsActive
                        : href === '/messaging'
                          ? isMessagingActive
                          : pathname === href

                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#F3F6F8] text-[#0A66C2]'
                        : 'text-slate-700 hover:bg-[#F3F6F8]'
                    }`}
                  >
                    <Icon
                      className="h-5 w-5 text-[#526477]"
                      fill={label === 'Messaging' ? 'currentColor' : 'none'}
                      fillOpacity={label === 'Messaging' ? 0.12 : 1}
                    />
                    <span>{label}</span>
                    {label === 'Messaging' && unreadMessageCount > 0 ? (
                      <span className="ml-auto rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {unreadMessageCount}
                      </span>
                    ) : null}
                  </Link>
                )
              })}

              {/* Notifications in mobile menu */}
              <Link
                href="/notifications"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  pathname === '/notifications'
                    ? 'bg-[#F3F6F8] text-[#0A66C2]'
                    : 'text-slate-700 hover:bg-[#F3F6F8]'
                }`}
              >
                <Bell className="h-5 w-5 text-[#526477]" />
                <span>Notifications</span>
                {unreadCount > 0 ? (
                  <span className="ml-auto rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </Link>

              {/* For Business links in mobile menu */}
              <div className="my-1 border-t border-[#E5E7EB]" />
              <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">For Business</p>
              {myAppsLinks.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-[#F3F6F8]"
                >
                  <Icon className="h-5 w-5 text-[#526477]" />
                  <span>{label}</span>
                </Link>
              ))}
              <Link
                href="/network/interests"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-[#F3F6F8]"
              >
                <Lightbulb className="h-5 w-5 text-[#526477]" />
                <span>Interests</span>
              </Link>
              <Link
                href="/premium"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[#0A66C2] transition hover:bg-[#F3F6F8]"
              >
                <PremiumIcon className="h-5 w-5" />
                <span>Try Premium</span>
              </Link>
            </nav>

            {/* Business & Advertise in mobile */}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F3F6F8]/50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Explore more for business</p>
                <div className="mt-2 space-y-1">
                  {exploreBusinessLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:text-[#0A66C2]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F3F6F8]/50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Advertise</p>
                <div className="mt-2 space-y-1">
                  {advertiseLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:text-[#0A66C2]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Profile in mobile */}
            <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-white p-3">
              <div className="flex items-center gap-3">
                <UserAvatar image={syncedAvatar} name={session.user.name} sizeClassName="h-10 w-10" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{session.user.name}</p>
                  <p className="truncate text-xs text-slate-500">{session.user.email}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg border border-[#0A66C2] py-2 text-center text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/60"
                >
                  View profile
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false)
                    signOut({ callbackUrl: '/search/people' })
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  )
}
