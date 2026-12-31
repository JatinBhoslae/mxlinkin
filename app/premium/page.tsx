import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import PricingTable from '@/components/pricing-table'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export const metadata = {
  title: 'Upgrade to Premium | MXLinkin',
  description: 'Unlock powerful features to grow your career and network'
}

export default async function PremiumPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { premiumTier: true, premiumExpiresAt: true }
  })

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
      <Header />

      {/* Current membership banner (only for paid users) */}
      {user?.premiumTier && user.premiumTier !== 'FREE' && (
        <div className="border-b border-[#0a66c2]/15 bg-[#0a66c2]/5">
          <div className="mx-auto flex max-w-[1128px] flex-col items-start justify-between gap-2 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:px-6">
            <p className="text-[#0a66c2]">
              <span className="font-semibold">
                {user.premiumTier === 'SALES_NAVIGATOR'
                  ? 'Sales Navigator'
                  : user.premiumTier === 'RECRUITER_LITE'
                    ? 'Recruiter Lite'
                    : user.premiumTier.charAt(0) + user.premiumTier.slice(1).toLowerCase()}
              </span>{' '}
              membership active
              {user.premiumExpiresAt && (
                <> — renews on{' '}
                  {new Date(user.premiumExpiresAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </>
              )}
            </p>
            <a
              href="/settings/billing"
              className="font-semibold text-[#0a66c2] hover:underline"
            >
              Manage in billing settings →
            </a>
          </div>
        </div>
      )}

      {/* Pricing table manages its own card layout and spacing */}
      <main className="flex-1">
        <PricingTable currentTier={user?.premiumTier || 'FREE'} />
      </main>

      {/* Slim one-line footer, LinkedIn-style */}
      <Footer variant="compact" />
    </div>
  )
}
