/**
 * POST /api/admin/verifications/[requestId]/resolve
 * Path alias for the app — the web uses /admin/verification-requests/[requestId] (PATCH).
 * Accepts { action: 'approve'|'reject', note?: string }.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { authorizeAdmin } from '@/lib/admin-helpers'
import {
  approveVerificationRequest,
  rejectVerificationRequest,
} from '@/lib/verification-service'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ requestId: string }> },
) {
  const session = await auth()
  const authError = authorizeAdmin(session)
  if (authError || !session?.user?.id) {
    return NextResponse.json(
      { error: authError?.error || 'Unauthorized' },
      { status: authError?.status || 401 },
    )
  }

  const { requestId } = await params
  const body = await req.json().catch(() => ({}))
  const action = typeof body.action === 'string' ? body.action : ''

  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json(
      { error: "Invalid action. Use 'approve' or 'reject'." },
      { status: 400 },
    )
  }

  try {
    const result =
      action === 'approve'
        ? await approveVerificationRequest(requestId, session.user.id)
        : await rejectVerificationRequest(requestId, session.user.id, body.note)

    if (!result) {
      return NextResponse.json({ error: 'Verification request not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, request: result })
  } catch (error) {
    console.error('Resolve verification error:', error)
    return NextResponse.json({ error: 'Failed to resolve verification request' }, { status: 500 })
  }
}
