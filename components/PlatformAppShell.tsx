import type { ReactNode } from 'react'

import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'

type PlatformAppShellProps = {
  children: ReactNode
  showSidebar?: boolean
}

export function PlatformAppShell({ children, showSidebar = true }: PlatformAppShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Header />
      <div className="platform-shell flex-1 py-6 sm:py-8">
        <div
          className={
            showSidebar
              ? 'flex flex-col gap-6 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-8'
              : 'w-full min-w-0'
          }
        >
          {showSidebar && (
            <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <Sidebar />
            </div>
          )}
          <div className="min-w-0">{children}</div>
        </div>
      </div>
      <Footer />
    </div>
  )
}