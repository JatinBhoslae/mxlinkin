import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateRefreshToken, generateToken, verifyRefreshToken } from '@/lib/jwt'

export async function POST(req: NextRequest) {
  try {
    const { refreshToken } = await req.json()

    if (!refreshToken || typeof refreshToken !== 'string') {
      return NextResponse.json({ error: 'Refresh token is required' }, { status: 400 })
    }

    const payload = verifyRefreshToken(refreshToken)
    if (!payload) {
      return NextResponse.json({ error: 'Invalid refresh token' }, { status: 401 })
    }

    const user = await prisma.user.findFirst({
      where: { id: payload.userId, status: 'ACTIVE' },
      select: { id: true, email: true, name: true, image: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'Invalid refresh token' }, { status: 401 })
    }

    const accessToken = generateToken(user.id, user.email)
    const rotatedRefreshToken = generateRefreshToken(user.id)

    return NextResponse.json({
      token: accessToken,
      refreshToken: rotatedRefreshToken,
      user
    })
  } catch (error) {
    console.error('Refresh token error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
