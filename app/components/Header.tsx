'use client'

import type { Session } from 'next-auth'
import { signOut } from 'next-auth/react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Bell,
  Bookmark,
  BriefcaseBusiness,
  ChevronDown,
  Home,
  LogOut,
  MessageSquare,
  Settings,
  UsersRound,
} from 'lucide-react'
import { NotificationsDropdown } from './NotificationsDropdown'
import { MobileMenu } from './MobileMenu'
import { SearchBar } from '@/components/SearchBar'

interface HeaderProps {
  session: Session | null
}

const navigationItems = [
  { href: '/feed', label: 'Home', icon: Home },
  { href: '/network', label: 'My Network', icon: UsersRound },
  { href: '/jobs', label: 'Jobs', icon: BriefcaseBusiness },
  { href: '/messaging', label: 'Messaging', icon: MessageSquare },
] as const

export function Header({ session }: HeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [isSigningOut, setIsSigningOut] = useState(false)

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
        console.error('Error fetching unread count:', error)
      }
    }

    void fetchUnreadCount()
    const interval = setInterval(() => void fetchUnreadCount(), 60000)
    return () => clearInterval(interval)
  }, [session?.user?.id])

  async function handleSignOut() {
    setIsSigningOut(true)
    try {
      await signOut({ redirect: true, callbackUrl: '/search/people' })
      router.refresh()
    } catch (error) {
      console.error('Failed to sign out:', error)
      setIsSigningOut(false)
    }
  }

  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || 'Me'
  const avatarLabel = (session?.user?.name || session?.user?.email || 'User')
    .charAt(0)
    .toUpperCase()

  return (
    <header className="sticky top-0 z-50 border-b border-[#e5e7eb] bg-white">
      <nav
        aria-label="Primary navigation"
        className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-5 lg:px-8"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2"
            aria-label="Linkin home"
          >
            <span className="hidden text-lg font-bold tracking-tight text-[#0a66c2] sm:inline">
              Linkin
            </span>
          </Link>

          {session && (
            <div className="hidden w-52 sm:block md:w-60">
              <SearchBar
                placeholder="Search"
                inputClassName="h-9 w-full rounded-md border border-transparent bg-[#edf3f8] pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-600 focus:border-[#0a66c2] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
                iconClassName="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600"
              />
            </div>
          )}
        </div>

        {session ? (
          <>
            <div className="hidden h-full shrink-0 items-center lg:flex">
              {navigationItems.map(({ href, label, icon: Icon }) => {
                const isActive =
                  href === '/feed'
                    ? pathname === '/feed' || pathname === '/'
                    : pathname === href || Boolean(pathname?.startsWith(`${href}/`))

                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-full min-w-[66px] flex-col items-center justify-center border-b-2 px-2 text-center transition-colors xl:min-w-[76px] ${
                      isActive
                        ? 'border-[#191919] text-[#191919]'
                        : 'border-transparent text-[#666666] hover:text-[#191919]'
                    }`}
                  >
                    <Icon className="h-[21px] w-[21px]" aria-hidden="true" />
                    <span className="mt-1 whitespace-nowrap text-[11px] font-medium leading-none">
                      {label}
                    </span>
                  </Link>
                )
              })}

              <div className="relative flex h-full items-center">
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen((open) => !open)}
                  aria-label={
                    unreadCount > 0
                      ? `Notifications, ${unreadCount} unread`
                      : 'Notifications'
                  }
                  aria-expanded={isNotificationsOpen}
                  className={`relative flex h-full min-w-[72px] flex-col items-center justify-center border-b-2 px-2 text-[#666666] transition-colors hover:text-[#191919] ${
                    isNotificationsOpen
                      ? 'border-[#191919] text-[#191919]'
                      : 'border-transparent'
                  }`}
                >
                  <span className="relative">
                    <Bell className="h-[21px] w-[21px]" aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#cc1016] px-1 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 text-[11px] font-medium leading-none">
                    Notifications
                  </span>
                </button>
                <NotificationsDropdown
                  isOpen={isNotificationsOpen}
                  onClose={() => setIsNotificationsOpen(false)}
                />
              </div>

              <div className="relative flex h-full items-center">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((open) => !open)}
                  aria-label="Open account menu"
                  aria-expanded={isAccountMenuOpen}
                  aria-controls="header-account-menu"
                  className={`flex h-full min-w-[64px] flex-col items-center justify-center border-b-2 px-2 text-[#666666] transition-colors hover:text-[#191919] ${
                    isAccountMenuOpen
                      ? 'border-[#191919] text-[#191919]'
                      : 'border-transparent'
                  }`}
                >
                  {session.user?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={session.user.image}
                      alt=""
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0a66c2] text-xs font-semibold text-white">
                      {avatarLabel}
                    </span>
                  )}
                  <span className="mt-1 flex items-center gap-0.5 text-[11px] font-medium leading-none">
                    {firstName}
                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>

                {isAccountMenuOpen && (
                  <div
                    id="header-account-menu"
                    className="absolute right-0 top-full z-[60] mt-1 w-72 overflow-hidden rounded-lg border border-[#d6d6d6] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
                  >
                    <div className="border-b border-slate-200 p-4">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {session.user?.name || session.user?.email}
                      </p>
                      {session.user?.email && (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {session.user.email}
                        </p>
                      )}
                      <Link
                        href="/profile"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="mt-3 block rounded-full border border-[#0a66c2] py-1 text-center text-sm font-semibold text-[#0a66c2] hover:bg-[#e8f3ff]"
                      >
                        View profile
                      </Link>
                    </div>
                    <div className="p-2">
                      <Link
                        href="/profile/saved"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center gap-3 rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                        Saved items
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center gap-3 rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        <Settings className="h-4 w-4" aria-hidden="true" />
                        Settings &amp; Privacy
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountMenuOpen(false)
                          void handleSignOut()
                        }}
                        disabled={isSigningOut}
                        className="flex w-full items-center gap-3 rounded border-t border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        {isSigningOut ? 'Signing out...' : 'Sign out'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <MobileMenu
              session={session}
              unreadCount={unreadCount}
            />
          </>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/auth/signin"
              className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:px-4"
            >
              Sign in
            </Link>
            <Link
              href="/auth/signup"
              className="rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2] transition-colors hover:bg-[#e8f3ff] sm:px-5"
            >
              Join now
            </Link>
          </div>
        )}
      </nav>
    </header>
  )
}
