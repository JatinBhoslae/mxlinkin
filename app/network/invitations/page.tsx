import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import InvitationsClient from '@/app/network/InvitationsClient'

export default async function InvitationsPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <InvitationsClient />
      </div>
    </div>
  )
}
