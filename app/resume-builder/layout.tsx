import type { ReactNode } from 'react'
import Link from 'next/link'

import { Header } from '@/components/Header'

export default function ResumeBuilderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <div className="flex-1 py-6 sm:py-8">
        {children}
      </div>
      <footer className="border-t border-slate-200 bg-white px-3 py-3 text-xs text-slate-600">
        <nav aria-label="Footer" className="flex items-center justify-center gap-3 whitespace-nowrap sm:gap-5">
          <span>© {new Date().getFullYear()} MXLinkin</span>
          <Link href="/about" className="hover:text-linkedin-blue hover:underline">About</Link>
          <Link href="/privacy" className="hover:text-linkedin-blue hover:underline">Privacy</Link>
          <Link href="/help" className="hover:text-linkedin-blue hover:underline">Help</Link>
        </nav>
      </footer>
    </div>
  )
}
