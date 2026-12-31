'use client'

import type { Session } from 'next-auth'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  Bell,
  BriefcaseBusiness,
  Home,
  Menu,
  MessageSquare,
  UsersRound,
  X,
} from 'lucide-react'
import { SearchBar } from '@/components/SearchBar'

interface MobileMenuProps {
  session: Session | null
  unreadCount?: number
}

const mobileNavigation = [
  { href: '/feed', label: 'Home', icon: Home },
  { href: '/network', label: 'My Network', icon: UsersRound },
  { href: '/jobs', label: 'Jobs', icon: BriefcaseBusiness },
  { href: '/messaging', label: 'Messaging', icon: MessageSquare },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/profile', label: 'Profile', icon: UsersRound },
] as const

export function MobileMenu({ session, unreadCount = 0 }: MobileMenuProps) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  if (!session) return null

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        aria-controls="mobile-primary-navigation"
      >
        {isOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          id="mobile-primary-navigation"
          className="fixed left-0 right-0 top-16 z-[60] max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pb-4 pt-3 shadow-lg"
        >
          <div className="mb-3">
            <SearchBar
              placeholder="Search"
              inputClassName="h-10 w-full rounded-md border border-transparent bg-[#edf3f8] pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-600 focus:border-[#0a66c2] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
              iconClassName="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600"
            />
          </div>

          <nav aria-label="Mobile navigation" className="grid gap-1">
            {mobileNavigation.map(({ href, label, icon: Icon }) => {
              const isActive =
                href === '/feed'
                  ? pathname === '/feed' || pathname === '/'
                  : pathname === href || Boolean(pathname?.startsWith(`${href}/`))

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setIsOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#e8f3ff] text-[#0a66c2]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{label}</span>
                  {label === 'Notifications' && unreadCount > 0 && (
                    <span className="ml-auto rounded-full bg-[#cc1016] px-2 py-0.5 text-xs font-semibold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>
      )}
    </div>
  )
}
