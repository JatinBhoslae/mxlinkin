import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { SearchPeopleClient } from './SearchPeopleClient'

export const dynamic = 'force-dynamic'

export default function PeopleSearchPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1">
        <Suspense fallback={<div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 py-6 w-full" />}>
          <SearchPeopleClient />
        </Suspense>
      </div>
      <Footer variant="compact" className="w-full px-4 py-5" />
    </div>
  )
}
