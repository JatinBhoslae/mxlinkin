import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { getUserPremiumTier } from '@/lib/premium-middleware'

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        premiumTier: true,
        premiumExpiresAt: true
      }
    });

    const effectiveTier = await getUserPremiumTier()
    const isActive = effectiveTier !== 'FREE'

    // Get InMail credits
    const credits = await prisma.inMailCredits.findUnique({
      where: { userId: session.user.id },
      select: { available: true }
    })

    return NextResponse.json({
      userId: user?.id ?? session.user.id,
      tier: effectiveTier,
      plan: effectiveTier,
      isActive,
      premiumExpiresAt: user?.premiumExpiresAt ?? null,
      credits: credits?.available || 0
    })
  } catch (error) {
    console.error('Premium subscription fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch subscription' },
        { status: 500 })
  }
}
