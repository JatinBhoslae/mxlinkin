import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ candidateId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { candidateId } = await params

    const saved = await prisma.savedCandidate.findUnique({
      where: {
        candidateId_recruiterId: {
          candidateId,
          recruiterId: session.user.id
        }
      }
    })

    return NextResponse.json({ saved: !!saved })
  } catch (error) {
    console.error('Error checking if candidate is saved:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ candidateId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { candidateId } = await params

    await prisma.savedCandidate.delete({
      where: {
        candidateId_recruiterId: {
          candidateId,
          recruiterId: session.user.id
        }
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing saved candidate:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ candidateId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { candidateId } = await params
    const { notes } = await request.json()

    const updated = await prisma.savedCandidate.update({
      where: {
        candidateId_recruiterId: {
          candidateId,
          recruiterId: session.user.id
        }
      },
      data: { notes: notes || null }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating saved candidate:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}
