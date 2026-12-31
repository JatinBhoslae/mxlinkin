import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { PremiumGate } from '@/components/PremiumGate'
import { LearningClient } from './LearningClient'

export const dynamic = 'force-dynamic'

export default function CoursesPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#f8f6f2]">
      <Header />
      <div className="platform-shell flex-1 py-6 sm:py-8 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <PremiumGate feature="learning_courses">
          <Suspense fallback={<div className="platform-panel rounded-[2rem] p-10 text-gray-600">Loading courses...</div>}>
            <LearningClient />
          </Suspense>
        </PremiumGate>
      </div>
      <Footer />
    </div>
  )
}
