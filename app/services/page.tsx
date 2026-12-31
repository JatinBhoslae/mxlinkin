import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Suspense } from 'react'
import { ServicesClient } from './ServicesClient'

export const dynamic = 'force-dynamic'

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 md:ml-0">
          <div className="max-w-6xl mx-auto p-6">
            <Suspense fallback={<div>Loading...</div>}>
              <ServicesClient />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
