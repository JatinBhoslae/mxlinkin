/**
 * POST /api/admin/appeals/[appealId]/resolve
 * Alias — the app calls /resolve as a sub-route.
 * Delegates to the PATCH handler on the parent route which handles resolution.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { AppealStatus } from '@prisma/client'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ appealId: string }> },
) {
  const session = await auth()
  const authError = authorizeAdmin(session)
  if (authError) {
    return NextResponse.json({ error: authError.error }, { status: authError.status })
  }

  const { appealId } = await params
  const { status, reviewerNotes } = await req.json()

  if (!status || !['APPROVED', 'REJECTED', 'UNDER_REVIEW'].includes(status)) {
    return NextResponse.json(
      { error: 'Valid status required (APPROVED, REJECTED, UNDER_REVIEW)' },
      { status: 400 },
    )
  }

  try {
    const appeal = await prisma.appeal.update({
      where: { id: appealId },
      data: {
        status: status as AppealStatus,
        reviewerNotes: reviewerNotes || null,
        reviewedById: session?.user?.id,
        reviewedAt: new Date(),
      },
    })
    return NextResponse.json({ appeal })
  } catch (error) {
    console.error('Resolve appeal error:', error)
    return NextResponse.json({ error: 'Failed to resolve appeal' }, { status: 500 })
  }
}
