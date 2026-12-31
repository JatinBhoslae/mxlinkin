import type { ReactNode } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export default function ApplicationsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
