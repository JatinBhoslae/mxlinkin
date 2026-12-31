import type { ReactNode } from 'react'
import { Header } from '@/components/Header'

export default function MessagingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <main className="flex-1 px-2 py-2 sm:px-4 sm:py-3 lg:px-6 flex flex-col">
        {children}
      </main>
    </div>
  )
}
