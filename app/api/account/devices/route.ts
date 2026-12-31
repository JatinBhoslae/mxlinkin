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
    const devices = await prisma.$queryRaw<any[]>`
      SELECT * FROM "UserDevice"
      WHERE "userId" = ${session.user.id}::uuid
      ORDER BY "lastActiveAt" DESC
    `

    return NextResponse.json(devices)
  } catch (error) {
    console.error('Devices fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch devices' },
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
  const deviceId = searchParams.get('deviceId')

  if (!deviceId) {
    return NextResponse.json(
        { error: 'Device ID required' },
        { status: 400 })
  }

  try {
    await prisma.$executeRaw`
      DELETE FROM "UserDevice"
      WHERE "id" = ${deviceId}::uuid AND "userId" = ${session.user.id}::uuid
    `

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Device removal error:', error)
    return NextResponse.json(
        { error: 'Failed to remove device' },
        { status: 500 })
  }
}
