import { Suspense } from 'react'
import { ArticlesClient } from './ArticlesClient'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export const dynamic = 'force-dynamic'

export default function ArticlesPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        <main className="min-w-0">
          <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading articles...</div>}>
            <ArticlesClient />
          </Suspense>
        </main>
      </div>
      <Footer />
    </div>
  )
}
