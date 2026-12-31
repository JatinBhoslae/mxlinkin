import type { ReactNode } from 'react'

import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export default function RecordingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <div className="flex-1 py-6 sm:py-8">
        {children}
      </div>
      <Footer />
    </div>
  )
}
