/**
 * GET/PUT /api/users/me/hiring
 * Toggle/get whether the current user is in "hiring mode" (looking to hire others).
 * Stored in Profile.services JSON-like encoding as a workaround until schema migration.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

const HIRING_FLAG = '__hiring__'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { services: true },
    })

    const hiring = profile?.services?.includes(HIRING_FLAG) ?? false
    return NextResponse.json({ hiring })
  } catch (error) {
    console.error('Get hiring status error:', error)
    return NextResponse.json({ error: 'Failed to get hiring status' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { hiring } = await req.json()

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true, services: true },
    })

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // Use services array to store the hiring flag as a workaround
    const currentServices = profile.services.filter((s: string) => s !== HIRING_FLAG)
    const updatedServices = hiring ? [...currentServices, HIRING_FLAG] : currentServices

    await prisma.profile.update({
      where: { id: profile.id },
      data: { services: updatedServices },
    })

    return NextResponse.json({ hiring: Boolean(hiring) })
  } catch (error) {
    console.error('Update hiring status error:', error)
    return NextResponse.json({ error: 'Failed to update hiring status' }, { status: 500 })
  }
}
