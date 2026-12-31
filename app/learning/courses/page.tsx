import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { LearningCoursesClient } from './LearningCoursesClient'

export const dynamic = 'force-dynamic'

export default function LearningCoursesPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <div>
        <Suspense fallback={<div className="flex-1" />}>
          <LearningCoursesClient />
        </Suspense>
      </div>
    </div>
  )
}
