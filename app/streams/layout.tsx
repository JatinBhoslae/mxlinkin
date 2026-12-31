import type { ReactNode } from 'react'
import Link from 'next/link'

import { Header } from '@/components/Header'
import { EventsSidebar } from '@/components/EventsSidebar'

export default function StreamsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />

      <div className="grid w-full flex-1 content-start gap-3 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <EventsSidebar active="streams" />
        <div className="min-w-0">{children}</div>
      </div>

      <footer className="border-t border-[#ece7dd] px-4 py-4 text-xs text-slate-600">
        <div className="mx-auto flex max-w-[1128px] flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/" className="font-bold text-[#0a66c2]">MXLinkin</Link>
          <Link href="/about" className="hover:text-[#0a66c2] hover:underline">About</Link>
          <Link href="/help" className="hover:text-[#0a66c2] hover:underline">Help Center</Link>
          <Link href="/privacy" className="hover:text-[#0a66c2] hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:text-[#0a66c2] hover:underline">Terms</Link>
          <Link href="/cookie-policy" className="hover:text-[#0a66c2] hover:underline">Cookie Policy</Link>
          <span>© {new Date().getFullYear()} MXLinkin</span>
        </div>
      </footer>
    </div>
  )
}
