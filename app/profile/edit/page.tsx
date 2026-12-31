import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import ProfileEditClient from '../ProfileEditClient'

export default async function EditProfilePage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="w-full">
        <ProfileEditClient />
      </div>
    </div>
  )
}
