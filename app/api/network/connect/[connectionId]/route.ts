import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PATCH /api/network/connect/[connectionId]/accept - accept connection request
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ connectionId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { connectionId } = await params
    const body = await req.json()
    const action = body.action // 'accept' or 'decline'

    const connection = await prisma.connection.findUnique({
      where: { id: connectionId }
    })

    if (!connection) {
      return NextResponse.json(
        { error: 'Connection request not found' },
        { status: 404 })
    }

    if (connection.toUserId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    const updatedConnection = await prisma.connection.update({
      where: { id: connectionId },

      data: {
        status: action === 'accept' ? 'ACCEPTED' : 'DECLINED'
      },
      include: {
        fromUser: { select: { id: true, name: true, image: true, email: true } },
        toUser: { select: { id: true, name: true, image: true, email: true } }
      }
    })

    // Create notification for the person who sent the request
    if (action === 'accept') {
      await prisma.notification.create({
        data: {
          userId: connection.fromUserId,
          type: 'CONNECTION_ACCEPTED',
          data: {
            acceptorId: session.user.id,
            acceptorName: session.user.name,
            connectionId
          }
        }
      })
    }

    return NextResponse.json(updatedConnection)
  } catch (error) {
    console.error('Update connection error:', error)
    return NextResponse.json(
        { error: 'Failed to update connection' },
        { status: 500 })
  }
}
