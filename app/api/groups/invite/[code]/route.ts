import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params

  if (!code || code.length === 0) {
    return NextResponse.json(
        { error: 'Invalid invite code' },
        { status: 400 })
  }

  try {
    const group = await prisma.group.findUnique({
      where: { inviteCode: code },
      select: {
        id: true,
        name: true,
        description: true,
        visibility: true,
        _count: {
          select: { members: true, posts: true }
        }
      }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Invite not found' },
        { status: 404 })
    }

    return NextResponse.json(group)
  } catch (error) {
    console.error('Error fetching group by invite:', error)
    return NextResponse.json(
        { error: 'Failed to load group' },
        { status: 500 }
      )
  }
}
