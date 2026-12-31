import type { ReactNode } from 'react'

import { PlatformAppShell } from '@/components/PlatformAppShell'

type PlatformRouteLayoutProps = {
  children: ReactNode
  showSidebar?: boolean
}

export function PlatformRouteLayout({ children, showSidebar = true }: PlatformRouteLayoutProps) {
  return <PlatformAppShell showSidebar={showSidebar}>{children}</PlatformAppShell>
}