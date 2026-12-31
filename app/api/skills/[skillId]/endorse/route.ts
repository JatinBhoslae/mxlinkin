import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ skillId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { skillId } = await params

    // Check if already endorsed
    const existingEndorsement = await prisma.skillEndorsement.findUnique({
      where: {
        skillId_endorserId: {
          skillId,
          endorserId: session.user.id
        }
      }
    })

    if (existingEndorsement) {
      // Remove endorsement
      await prisma.skillEndorsement.delete({
        where: { id: existingEndorsement.id }
      })

      return NextResponse.json({ endorsed: false })
    } else {
      // Add endorsement
      await prisma.skillEndorsement.create({
        data: {
          skillId,
          endorserId: session.user.id
        }
      })

      return NextResponse.json({ endorsed: true })
    }
  } catch (error) {
    console.error('Endorsement error:', error)
    return NextResponse.json(
        { error: 'Failed to toggle endorsement' },
        { status: 500 })
  }
}