import type { ReactNode } from 'react'

import { PlatformRouteLayout } from '@/components/PlatformRouteLayout'

export default function SchedulePostsLayout({ children }: { children: ReactNode }) {
  return <PlatformRouteLayout>{children}</PlatformRouteLayout>
}