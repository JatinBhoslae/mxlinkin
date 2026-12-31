// Update profile section order and visibility
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { Prisma } from '@prisma/client'

export async function PUT(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { sections } = body

    if (!Array.isArray(sections)) {
      return NextResponse.json(
        { error: 'Sections must be an array' },
        { status: 400 })
    }

    const updated = await prisma.profileSettings.upsert({
      where: { userId: session.user.id },
      update: {
        sectionOrder: sections as unknown as Prisma.InputJsonValue,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        sectionOrder: sections as unknown as Prisma.InputJsonValue
      }
    })

    return NextResponse.json({ success: true, sections: updated.sectionOrder })
  } catch (error) {
    console.error('Failed to update profile sections:', error)
    return NextResponse.json(
        { error: 'Failed to update sections' },
        { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  // Support POST as well for flexibility
  return PUT(req)
}
