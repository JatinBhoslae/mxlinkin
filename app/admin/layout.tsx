'use client'

import { useSession } from 'next-auth/react'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { isAdminSession } from '@/lib/admin-helpers'
import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  Flag,
  ShieldAlert,
  MessageSquareWarning,
  BadgeCheck,
  CreditCard,
  Settings2,
  ScrollText,
  Briefcase,
  Building2,
  ChevronRight,
  Shield,
  LogOut,
  Bell,
  Globe,
  Package,
  ShieldCheck, Ban, BarChart3, Activity,} from 'lucide-react'
import { signOut } from 'next-auth/react'

type NavLeaf = { label: string; icon: React.ElementType; href: string; exact?: boolean }
type NavGroup = { group: string; items: NavLeaf[] }
type NavItem = NavLeaf | NavGroup

const NAV: NavItem[] = [
  {
    label: 'Overview',
    icon: LayoutDashboard,
    href: '/admin',
    exact: true,
  },
  {
    group: 'Users',
    items: [
      { label: 'All Users', icon: Users, href: '/admin/users' },
      { label: 'Badges', icon: BadgeCheck, href: '/admin/badges' },
      { label: 'Subscriptions', icon: CreditCard, href: '/admin/subscriptions' },
      { label: 'Verification', icon: ShieldCheck, href: '/admin/verification' },
    ],
  },
  {
    group: 'Moderation',
    items: [
      { label: 'Moderation Center', icon: Shield, href: '/admin/moderation' },
      { label: 'Reports Queue', icon: Flag, href: '/admin/reports' },
      { label: 'Appeals', icon: ShieldAlert, href: '/admin/appeals' },
      { label: 'Content Flags', icon: MessageSquareWarning, href: '/admin/content' },
      { label: 'IP Bans', icon: Ban, href: '/admin/ip-bans' },
    ],
  },
  {
    group: 'Platform',
    items: [
      { label: 'Analytics', icon: BarChart3, href: '/admin/analytics' },
      { label: 'Jobs', icon: Briefcase, href: '/admin/jobs' },
      { label: 'Companies', icon: Building2, href: '/admin/companies' },
      { label: 'Pricing Plans', icon: Package, href: '/admin/plans' },
      { label: 'Feature Flags', icon: Globe, href: '/admin/settings' },
    ],
  },
  {
    group: 'System',
    items: [
      { label: 'Activity Feed', icon: Activity, href: '/admin/activity' },
      { label: 'Activity Logs', icon: ScrollText, href: '/admin/logs' },
    ],
  },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (status === 'loading') return
    if (status === 'unauthenticated') {
      router.replace('/auth/signin')
      return
    }
    if (!isAdminSession(session)) {
      router.replace('/')
    }
  }, [session, status, router])

  if (status === 'loading' || !isAdminSession(session)) {
    return (
      <div className="min-h-screen bg-[#0a0f1a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Shield className="h-10 w-10 text-blue-400 animate-pulse" />
          <p className="text-sm text-slate-400">Verifying access…</p>
        </div>
      </div>
    )
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href
    return pathname === href || (pathname?.startsWith(href + '/') ?? false)
  }

  return (
    <div className="min-h-screen bg-[#0d1117] flex">
      {/* ── SIDEBAR ── */}
      <aside className="w-60 min-h-screen bg-[#0a0f1a] border-r border-white/[0.06] flex flex-col fixed top-0 left-0 bottom-0 z-40">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm leading-none">Admin Console</p>
              <p className="text-slate-500 text-[10px] mt-0.5">MXLinkin Platform</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
          {NAV.map((item, i) => {
            if ('href' in item) {
              const active = isActive(item.href, item.exact)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${
                    active
                      ? 'bg-blue-600/20 text-blue-400 shadow-[inset_0_0_0_1px_rgba(59,130,246,0.3)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                  {active && <ChevronRight className="h-3 w-3 ml-auto opacity-60" />}
                </Link>
              )
            }
            return (
              <div key={item.group}>
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-600">
                  {item.group}
                </p>
                <div className="space-y-0.5">
                  {item.items.map((sub) => {
                    const active = isActive(sub.href)
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${
                          active
                            ? 'bg-blue-600/20 text-blue-400 shadow-[inset_0_0_0_1px_rgba(59,130,246,0.3)]'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <sub.icon className="h-4 w-4 shrink-0" />
                        {sub.label}
                        {active && <ChevronRight className="h-3 w-3 ml-auto opacity-60" />}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-white/[0.06] space-y-1">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <Globe className="h-4 w-4" />
            View Platform
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: '/search/people' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div className="flex-1 ml-60 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="h-14 bg-[#0a0f1a]/80 backdrop-blur border-b border-white/[0.06] sticky top-0 z-30 flex items-center px-6 justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span>Admin</span>
            {pathname && pathname !== '/admin' && (
              <>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="text-white capitalize">
                  {pathname.split('/').filter(Boolean).slice(1).join(' › ')}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors">
              <Bell className="h-4 w-4 text-slate-400" />
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5">
              <div className="h-6 w-6 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-[10px] font-bold text-white">
                {session?.user?.name?.[0]?.toUpperCase() ?? 'A'}
              </div>
              <span className="text-[12px] font-medium text-white">{session?.user?.name ?? 'Admin'}</span>
              <span className="text-[10px] font-bold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">ADMIN</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
