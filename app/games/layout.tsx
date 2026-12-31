import type { ReactNode } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export default function GamesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        <main className="w-full flex justify-center">{children}</main>
      </div>
      <Footer />
    </div>
  )
}