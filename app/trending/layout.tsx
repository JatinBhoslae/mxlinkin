import type { ReactNode } from 'react'

import { PlatformRouteLayout } from '@/components/PlatformRouteLayout'

export default function TrendingLayout({ children }: { children: ReactNode }) {
  return <PlatformRouteLayout>{children}</PlatformRouteLayout>
}