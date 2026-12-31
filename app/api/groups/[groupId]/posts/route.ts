import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

interface MediaInput {
  url: string
  contentType: string
  s3Key?: string
  size?: number
}

// GET /api/groups/[groupId]/posts - list group posts
export async function GET(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = 20
    const skip = (page - 1) * limit

    const group = await prisma.group.findUnique({ where: { id: groupId } })
    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } }
    })

    const isOwner = group.ownerId === session.user.id
    const isActiveMember = membership?.status === 'ACTIVE'
    if (!isActiveMember && !isOwner) {
      return NextResponse.json(
        { error: 'Join the group to view posts' },
        { status: 403 })
    }

    const userId = session.user.id

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: { groupId },
        include: {
          author: { select: { id: true, name: true, image: true, email: true } },
          reactions: { select: { type: true, userId: true } },
          _count: { select: { comments: true, reactions: true, shares: true } },
          hashtags: { select: { name: true } },
          media: { select: { url: true, contentType: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.post.count({ where: { groupId } }),
    ])

    return NextResponse.json({
      posts: posts.map((post) => {
        const { reactions, ...rest } = post
        const reactionCounts = reactions.reduce((acc, r) => {
          acc[r.type] = (acc[r.type] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        const userReaction = reactions.find((r) => r.userId === userId)?.type || null
        return {
          ...rest,
          reactions: reactionCounts,
          userReaction
        }
      }),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Group posts list error:', error)
    return NextResponse.json(
        { error: 'Failed to load group posts' },
        { status: 500 })
  }
}

// POST /api/groups/[groupId]/posts - create group post (member only)
export async function POST(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params
    const body = await req.json()
    const { content, media, hashtags } = body

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 })
    }

    // Ensure group exists and user is member
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } },
      select: { status: true, role: true }
    });

    if (!membership || membership.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Only active members can post' },
        { status: 403 }
      );
    }

    const hashtagRegex = /#[\w]+/g
    const extractedHashtags = content.match(hashtagRegex) || []
    const uniqueHashtags = [...new Set([...extractedHashtags, ...(hashtags || [])])]
      .slice(0, 10)
      .map((tag: string) => tag.toLowerCase().replace('#', ''))

    const post = await prisma.post.create({
      data: {
        authorId: session.user.id,
        groupId,
        content,
        visibility: 'PUBLIC',
        hashtags: uniqueHashtags.length
          ? {
              connectOrCreate: uniqueHashtags.map((tag: string) => ({
                where: { name: tag },
                create: { name: tag }
              }))
            }
          : undefined,
        media: media
          ? {
              create: media.map((m: MediaInput) => ({
                url: m.url,
                contentType: m.contentType,
                s3Key: m.s3Key,
                size: m.size
              }))
            }
          : undefined
      },

      include: {
        author: { select: { id: true, name: true, image: true, email: true } },
        media: { select: { url: true, contentType: true } },
        _count: { select: { comments: true, reactions: true, shares: true } }
      }
    })

    return NextResponse.json(post, { status: 201 })
  } catch (error) {
    console.error('Group post create error:', error)
    return NextResponse.json(
        { error: 'Failed to create group post' },
        { status: 500 })
  }
}
