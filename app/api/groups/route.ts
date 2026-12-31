import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'

// GET /api/groups - list groups with search and membership info
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    const visibilityParam = searchParams.get('visibility')
    const visibility =
      visibilityParam === 'PUBLIC' || visibilityParam === 'PRIVATE' ? visibilityParam : undefined
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    const where: Prisma.GroupWhereInput = {
      deletedAt: null, // Exclude soft-deleted groups
      ...(visibility ? { visibility } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } }
            ]
          }
        : {})
    }

    const [groups, total] = await Promise.all([
      prisma.group.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          visibility: true,
          ownerId: true,
          owner: { select: { id: true, name: true, image: true } },
          createdAt: true,
          _count: { select: { posts: true } },
          members: session?.user?.id
            ? {
                where: { userId: session.user.id },
                select: { status: true }
              }
            : undefined
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.group.count({ where }),
    ])

    const groupIds = groups.map((g) => g.id)
    const memberCounts = groupIds.length
      ? await prisma.groupMember.groupBy({
          by: ['groupId', 'status'],
          where: { groupId: { in: groupIds } },
          _count: { _all: true }
        })
      : []

    const countMap = memberCounts.reduce<Record<string, { active: number; pending: number }>>((acc, cur) => {
      if (!acc[cur.groupId]) acc[cur.groupId] = { active: 0, pending: 0 }
      if (cur.status === 'ACTIVE') acc[cur.groupId].active = cur._count._all
      if (cur.status === 'PENDING') acc[cur.groupId].pending = cur._count._all
      return acc
    }, {})

    const mapped = groups.map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      createdAt: g.createdAt,
      owner: g.owner,
      memberCount: countMap[g.id]?.active ?? 0,
      pendingCount: countMap[g.id]?.pending ?? 0,
      postCount: g._count.posts,
      isMember: !!g.members && g.members.some((m) => m.status === 'ACTIVE'),
      isPending: !!g.members && g.members.some((m) => m.status === 'PENDING'),
      isOwner: session?.user?.id === g.ownerId,
      visibility: g.visibility
    }))

    return NextResponse.json({ groups: mapped, total, limit, offset })
  } catch (error) {
    console.error('Groups list error:', error)
    return NextResponse.json(
        { error: 'Failed to load groups' },
        { status: 500 })
  }
}

// POST /api/groups - create new group
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { name, description, visibility } = body

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Group name is required' },
        { status: 400 })
    }

    const group = await prisma.group.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        visibility: visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
        ownerId: session.user.id,
        members: {
          create: {
            userId: session.user.id,
            status: 'ACTIVE',
            role: 'OWNER'
          }
        }
      },

      select: {
        id: true,
        description: true,
        owner: { select: { id: true, name: true, image: true } },
        createdAt: true,
        _count: { select: { members: true } }
      }
    })
    return NextResponse.json(group, { status: 201 })
  } catch (error) {
    console.error('Group creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create group' },
        { status: 500 })
  }
}
