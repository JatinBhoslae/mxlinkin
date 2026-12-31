import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Undo2, ShieldCheck, PhoneOff } from 'lucide-react'

export const metadata = {
  title: 'Checkout Canceled | MXLinkin',
  description: 'Your MXLinkin Premium checkout was canceled'
}

export default async function PremiumCanceledPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string | string[] }>
}) {
  const { plan } = await searchParams
  const planName = typeof plan === 'string' && plan
    ? plan.charAt(0) + plan.slice(1).toLowerCase().replace('_', ' ')
    : 'Premium'

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
      <Header />
      <div className="flex flex-1 items-start justify-center px-4 py-12">
        <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="bg-gradient-to-b from-[#fdf5f5] to-white px-6 py-10 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-200">
              <PhoneOff className="h-8 w-8 text-gray-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Checkout canceled
            </h1>
            <p className="mt-2 text-gray-600">
              No worries — your {planName} checkout was canceled and no payment was
              taken. Your account is unchanged.
            </p>
          </div>

          <div className="border-t border-gray-100 px-6 py-6">
            <ul className="mx-auto max-w-sm space-y-3 text-sm text-gray-700">
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0a66c2]" />
                Nothing was charged to your card.
              </li>
              <li className="flex items-start gap-3">
                <Undo2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0a66c2]" />
                You can restart checkout whenever you&apos;re ready.
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50 px-6 py-6 sm:flex-row sm:justify-center">
            <Link
              href="/premium"
              className="inline-flex items-center justify-center rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182]"
            >
              Try again
            </Link>
            <Link
              href="/feed"
              className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-6 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            >
              Back to feed
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
