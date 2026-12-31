import type { ReactNode } from 'react'
import { Header } from '@/components/Header'

export default function GroupsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />
      {children}
    </div>
  )
}
