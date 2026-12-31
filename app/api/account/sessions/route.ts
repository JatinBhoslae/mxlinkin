import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const sessions = await prisma.$queryRaw<any[]>`
      SELECT * FROM "UserSession"
      WHERE "userId" = ${session.user.id}::uuid
      ORDER BY "createdAt" DESC
    `

    return NextResponse.json(sessions)
  } catch (error) {
    console.error('Sessions fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch sessions' },
        { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get('sessionId')
  const all = searchParams.get('all') === 'true'

  try {
    if (all) {
      // Revoke all sessions except current - this would need session ID tracking
      await prisma.$executeRaw`
        DELETE FROM "UserSession"
        WHERE "userId" = ${session.user.id}::uuid
      `
    } else if (sessionId) {
      await prisma.$executeRaw`
        DELETE FROM "UserSession"
        WHERE "id" = ${sessionId}::uuid AND "userId" = ${session.user.id}::uuid
      `
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Session revoke error:', error)
    return NextResponse.json(
        { error: 'Failed to revoke session' },
        { status: 500 })
  }
}
