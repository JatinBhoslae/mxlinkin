import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json()

    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    const verificationRecord = await prisma.verificationToken.findFirst({
      where: {
        token,
        identifier: {
          startsWith: 'email-verify:'
        }
      }
    })

    if (!verificationRecord || verificationRecord.expires < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 })
    }

    const email = verificationRecord.identifier.replace('email-verify:', '')

    await prisma.$transaction([
      prisma.user.update({
        where: { email },
        data: { emailVerified: new Date() }
      }),
      prisma.verificationToken.deleteMany({
        where: { identifier: verificationRecord.identifier }
      })
    ])

    return NextResponse.json({ success: true, message: 'Email verified successfully' })
  } catch (error) {
    console.error('Verify email error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
