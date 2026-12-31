import type { ReactNode } from 'react'

import { PlatformRouteLayout } from '@/components/PlatformRouteLayout'

export default function MentionsLayout({ children }: { children: ReactNode }) {
  return <PlatformRouteLayout>{children}</PlatformRouteLayout>
}