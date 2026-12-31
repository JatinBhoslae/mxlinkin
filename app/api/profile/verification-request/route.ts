import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import {
  getLatestVerificationRequest,
  hasProfileVerificationBadge,
  submitVerificationRequest
} from '@/lib/verification-service'

export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [request, isVerified] = await Promise.all([
      getLatestVerificationRequest(session.user.id),
      hasProfileVerificationBadge(session.user.id)
    ])

    return NextResponse.json({
      request,
      isVerified
    })
  } catch (error) {
    console.error('Error fetching verification request:', error)
    return NextResponse.json(
      { error: 'Failed to fetch verification request' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const description = typeof body.description === 'string' ? body.description.trim() : undefined

    const request = await submitVerificationRequest(session.user.id, description)

    return NextResponse.json({
      success: true,
      request
    })
  } catch (error) {
    console.error('Error creating verification request:', error)
    return NextResponse.json(
      { error: 'Failed to create verification request' },
      { status: 500 }
    )
  }
}
