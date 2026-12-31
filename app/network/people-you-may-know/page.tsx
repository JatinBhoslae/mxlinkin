import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import PeopleYouMayKnowClient from '@/app/network/PeopleYouMayKnowClient'

export default async function PeopleYouMayKnowPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <PeopleYouMayKnowClient />
      </div>
    </div>
  )
}
