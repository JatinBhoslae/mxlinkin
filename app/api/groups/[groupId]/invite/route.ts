import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

// GET /api/groups/[groupId]/invite - get or generate invite link
export async function GET(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ownerId: true, inviteCode: true, inviteLink: true }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    if (group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    // Self-heal: if inviteCode exists but inviteLink was never persisted, rebuild it
    let inviteLink = group.inviteLink
    if (group.inviteCode && !inviteLink) {
      inviteLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/groups/invite/${group.inviteCode}`
      await prisma.group.update({
        where: { id: groupId },
        data: { inviteLink }
      })
    }

    return NextResponse.json({
      inviteCode: group.inviteCode,
      inviteLink
    })
  } catch (error) {
    console.error('Get invite error:', error)
    return NextResponse.json(
        { error: 'Failed to get invite link' },
        { status: 500 })
  }
}

// POST /api/groups/[groupId]/invite - generate new invite link
export async function POST(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ownerId: true }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    if (group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    // Generate random 12-character code
    const inviteCode = crypto.randomBytes(6).toString('hex').toUpperCase()
    const inviteLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/groups/invite/${inviteCode}`

    const updated = await prisma.group.update({
      where: { id: groupId },
      data: {
        inviteCode,
        inviteLink
      },
      select: { inviteCode: true, inviteLink: true }
    })

    return NextResponse.json({
      inviteCode: updated.inviteCode,
      inviteLink: updated.inviteLink
    })
  } catch (error) {
    console.error('Generate invite error:', error)
    return NextResponse.json(
        { error: 'Failed to generate invite link' },
        { status: 500 })
  }
}

// DELETE /api/groups/[groupId]/invite - revoke invite link
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ownerId: true }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    if (group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    await prisma.group.update({
      where: { id: groupId },
      data: {
        inviteCode: null
      }
    })

    return NextResponse.json({
      ok: true
    })
  } catch (error) {
    console.error('Revoke invite error:', error)
    return NextResponse.json(
        { error: 'Failed to revoke invite link' },
        { status: 500 })
  }
}
