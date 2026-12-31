'use client'
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link'
import { CalendarDays, Radio, UserRound } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useProfileImages } from '@/contexts/ProfileImagesContext'

export function EventsSidebar({ active }: { active: 'events' | 'streams' }) {
  const { data: session } = useSession()
  const { getPhotoUrl } = useProfileImages()
  const user = session?.user
  const photo = user?.id ? getPhotoUrl(user.id, user.image) : user?.image
  const items = [
    { href: '/events', label: 'Events', icon: CalendarDays, key: 'events' },
    { href: '/streams', label: 'Live Streaming', icon: Radio, key: 'streams' },
  ] as const

  return (
    <aside className="w-full self-start border-r border-shell-border bg-white p-4 lg:sticky lg:top-20 lg:min-h-[calc(100vh-5rem)]">
      <div className="flex items-center gap-3 border-b border-shell-border pb-4 text-left">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-700 text-white">
          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-6 w-6" />}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-gray-900">{user?.name || 'MXLinkin Member'}</p>
          {user?.email && <p className="mt-1 break-all text-sm text-gray-500">{user.email}</p>}
        </div>
      </div>
      <nav aria-label="Events navigation" className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
        {items.map(({ href, label, icon: Icon, key }) => (
          <Link key={key} href={href} aria-current={active === key ? 'page' : undefined}
            onNavigate={key === 'streams' && active !== 'streams' ? event => {
              event.preventDefault()
              window.location.assign(href)
            } : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-blue-50 ${active === key ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-700'}`}>
            <Icon className="h-5 w-5 shrink-0" />{label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}
