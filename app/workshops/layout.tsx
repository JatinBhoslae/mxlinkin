import type { ReactNode } from 'react'

import { PlatformRouteLayout } from '@/components/PlatformRouteLayout'

export default function WorkshopsLayout({ children }: { children: ReactNode }) {
  return <PlatformRouteLayout>{children}</PlatformRouteLayout>
}