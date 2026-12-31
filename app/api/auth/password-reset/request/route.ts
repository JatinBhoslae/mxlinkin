import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { sendPasswordResetEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    const normalizedEmail = String(email || '').trim().toLowerCase()

    if (!normalizedEmail) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true }
    })

    // Always return success to avoid user enumeration.
    if (!user) {
      return NextResponse.json({ success: true, message: 'If an account exists, a reset email has been sent.' })
    }

    const identifier = `password-reset:${normalizedEmail}`
    const resetToken = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 60 * 60 * 1000)

    await prisma.verificationToken.deleteMany({ where: { identifier } })
    await prisma.verificationToken.create({
      data: {
        identifier,
        token: resetToken,
        expires
      }
    })

    await sendPasswordResetEmail(normalizedEmail, resetToken)

    return NextResponse.json({ success: true, message: 'If an account exists, a reset email has been sent.' })
  } catch (error) {
    console.error('Password reset request error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
