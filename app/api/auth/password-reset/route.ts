import { NextRequest, NextResponse } from 'next/server'
import { hash } from 'bcryptjs'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { token, password } = await req.json()

    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    const resetRecord = await prisma.verificationToken.findFirst({
      where: {
        token,
        identifier: {
          startsWith: 'password-reset:'
        }
      }
    })

    if (!resetRecord || resetRecord.expires < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 })
    }

    const email = resetRecord.identifier.replace('password-reset:', '')
    const passwordHash = await hash(password, 10)

    await prisma.$transaction([
      prisma.user.update({
        where: { email },
        data: { passwordHash }
      }),
      prisma.verificationToken.deleteMany({ where: { identifier: resetRecord.identifier } })
    ])

    return NextResponse.json({ success: true, message: 'Password reset successful' })
  } catch (error) {
    console.error('Password reset error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
