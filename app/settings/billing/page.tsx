import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import SubscriptionStatus from '@/components/subscription-status'
import BillingPortalButton from '@/components/billing-portal-button'

export const metadata = {
  title: 'Billing Settings | MXLinkin',
  description: 'Manage your subscription and billing'
}

export default async function BillingSettingsPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect('/login')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      premiumTier: true,
      premiumExpiresAt: true,
      subscriptions: true
    }
  })

  const hasSubscription = user?.subscriptions?.stripeCustomerId

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900">
            Billing & Subscription
          </h1>
          <p className="mt-2 text-gray-600 text-sm">
            Manage your subscription, billing information, and invoices
          </p>
        </div>

        <div className="space-y-6">
          {/* Subscription Status */}
          <div>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Current Subscription
            </h2>
            <SubscriptionStatus />
          </div>

          {/* Billing Management */} {hasSubscription && (
            <div className="rounded border border-gray-200 bg-white p-6">
              <h2 className="mb-2 text-lg font-semibold text-gray-900">
                Billing Management
              </h2>
              <p className="mb-4 text-sm text-gray-600">
                Update your payment methods, view invoices, and manage billing information
              </p>
              <BillingPortalButton />
            </div>
          )} {/* Upgrade Options */} {user?.premiumTier === 'FREE' && (
            <div className="rounded border border-blue-200 bg-blue-50 p-6">
              <h2 className="mb-2 text-lg font-semibold text-blue-900">
                Unlock Premium Features
              </h2>
              <p className="mb-4 text-sm text-blue-700">
                Upgrade to access advanced features like InMail, profile views,
                analytics, and more.
              </p>
              <a
                href="/premium"
                className="inline-block rounded-full bg-blue-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
              >
                View Plans
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
