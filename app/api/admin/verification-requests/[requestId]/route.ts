import { auth } from '@/lib/api-auth'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { NextRequest, NextResponse } from 'next/server'
import {
  approveVerificationRequest,
  rejectVerificationRequest
} from '@/lib/verification-service'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  try {
    const session = await auth()
    const authError = authorizeAdmin(session)

    if (authError || !session?.user?.id) {
      return NextResponse.json(
        { error: authError?.error || 'Unauthorized' },
        { status: authError?.status || 401 }
      )
    }

    const { requestId } = await params
    const body = await req.json().catch(() => ({}))
    const action = typeof body.action === 'string' ? body.action : ''

    if (action !== 'approve' && action !== 'reject') {
      return NextResponse.json(
        { error: "Invalid action. Use 'approve' or 'reject'." },
        { status: 400 }
      )
    }

    const result =
      action === 'approve'
        ? await approveVerificationRequest(requestId, session.user.id)
        : await rejectVerificationRequest(requestId, session.user.id, body.note)

    if (!result) {
      return NextResponse.json(
        { error: 'Verification request not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, request: result })
  } catch (error) {
    console.error('Error updating verification request:', error)
    return NextResponse.json(
      { error: 'Failed to update verification request' },
      { status: 500 }
    )
  }
}
