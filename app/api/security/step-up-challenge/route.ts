import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { logSecurityEvent } from '@/lib/security-middleware'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const password = typeof body.password === 'string' ? body.password : ''

    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        passwordHash: true
      }
    })

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Password challenge unavailable' }, { status: 400 })
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash)
    if (!isValidPassword) {
      await logSecurityEvent(
        user.id,
        'STEP_UP_CHALLENGE_FAILED',
        {
          resource: 'security-challenge'
        },
        'medium'
      )

      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    await logSecurityEvent(
      user.id,
      'STEP_UP_CHALLENGE_PASSED',
      {
        resource: 'security-challenge'
      },
      'low'
    )

    return NextResponse.json({
      success: true,
      verifiedAt: new Date().toISOString(),
      validForSeconds: 300
    })
  } catch (error) {
    console.error('Failed step-up challenge:', error)
    return NextResponse.json({ error: 'Failed step-up challenge' }, { status: 500 })
  }
}
