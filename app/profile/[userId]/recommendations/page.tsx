import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Footer } from '@/components/Footer'
import RecommendationsClient from './recommendations-client'

export const dynamic = 'force-dynamic'

export default async function UserRecommendationsPage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const { userId } = await params

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <div className="flex-1">
          <RecommendationsClient userId={userId} />
        </div>
      </div>
      <Footer />
    </div>
  )
}
