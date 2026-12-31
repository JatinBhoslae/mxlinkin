import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getUserPremiumTier } from '@/lib/premium-middleware'
import { ensureInMailCredits, getSentInMailMessages } from '@/lib/inmail'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id
  const tier = await getUserPremiumTier()
  const credits = await ensureInMailCredits(userId, tier)
  const messages = await getSentInMailMessages(userId)

  return NextResponse.json({
    totalCredits: credits.total,
    usedCredits: credits.used,
    availableCredits: credits.available,
    monthlyAllowance: credits.monthlyAllowance,
    resetDate: credits.resetDate.toISOString(),
    messages
  })
}
