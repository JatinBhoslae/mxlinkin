import type { ReactNode } from 'react'
import Link from 'next/link'

import { Header } from '@/components/Header'

export default function MediaLibraryLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <div className="flex-1 py-6 sm:py-8">
        {children}
      </div>
      <footer className="overflow-x-auto border-t border-gray-200 px-4 py-4 text-xs text-gray-600">
        <nav aria-label="Footer" className="mx-auto flex w-max items-center gap-4 whitespace-nowrap">
          <Link href="/" className="font-bold text-[#0a66c2]">MXLinkin</Link>
          <Link href="/about" className="hover:underline">About</Link>
          <Link href="/help" className="hover:underline">Help</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <span>© {new Date().getFullYear()} MXLinkin</span>
        </nav>
      </footer>
    </div>
  )
}
