import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import type { ConnectionStatus } from '@prisma/client'

// PUT /api/network/requests/:id - accept/reject
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })

    const { id } = await params
    const body = await req.json()
    const { action } = body as { action: 'accept' | 'reject' }
    if (!['accept', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 })
    }

    const existing = await prisma.connection.findUnique({ where: { id } })
    if (!existing) return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 })

    // Only recipient can accept/reject
    if (existing.toUserId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not allowed' },
        { status: 403 })
    }

    const updated = await prisma.connection.update({
      where: { id },
      data: {
        status: (action === 'accept' ? 'ACCEPTED' : 'DECLINED') as ConnectionStatus
      }
    })

    if (action === 'accept') {
      // Optional notification to requester
      await prisma.notification.create({
        data: {
          userId: existing.fromUserId,
          type: 'CONNECTION_ACCEPTED',
          data: { byUserId: session.user.id }
        }
      })
    }

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update request error:', error)
    return NextResponse.json(
        { error: 'Failed to update request' },
        { status: 500 })
  }
}

// DELETE /api/network/requests/:id - cancel (by requester)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    const { id } = await params

    const existing = await prisma.connection.findUnique({ where: { id } })
    if (!existing) return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 })

    if (existing.fromUserId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not allowed' },
        { status: 403 })
    }

    await prisma.connection.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Cancel request error:', error)
    return NextResponse.json(
        { error: 'Failed to cancel request' },
        { status: 500 })
  }
}
