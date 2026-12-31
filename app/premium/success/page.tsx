import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import PaymentSuccessClient from './PaymentSuccessClient'

export const metadata = {
  title: 'Payment Successful | MXLinkin',
  description: 'Your MXLinkin Premium payment confirmation'
}

export default async function PremiumSuccessPage() {
  const session = await auth()
  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
      <Header />
      <div className="flex-1">
        <PaymentSuccessClient />
      </div>
      <Footer />
    </div>
  )
}
