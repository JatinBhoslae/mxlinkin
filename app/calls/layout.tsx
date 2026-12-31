import type { ReactNode } from 'react'
import { Header } from '@/components/Header'
import Link from 'next/link'

export default function CallsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <div className="flex-1 py-6 sm:py-8">
        {children}
      </div>
      <footer className="border-t border-gray-200 px-4 py-5 text-xs text-gray-500">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span className="font-semibold text-blue-700">MXLinkin ? {new Date().getFullYear()}</span>
          <Link href="/about" className="hover:text-blue-700 hover:underline">About</Link>
          <Link href="/help" className="hover:text-blue-700 hover:underline">Help Center</Link>
          <Link href="/privacy" className="hover:text-blue-700 hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:text-blue-700 hover:underline">Terms</Link>
        </div>
      </footer>
    </div>
  )
}
