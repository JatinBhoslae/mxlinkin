import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

// GET /api/posts/search?q=...&limit=...&cursor=...
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') ?? searchParams.get('query') ?? ''
  const limit = Math.min(Number(searchParams.get('limit') ?? '20'), 50)
  const cursor = searchParams.get('cursor')

  if (!q.trim()) {
    return NextResponse.json({ posts: [], nextCursor: null })
  }

  const posts = await prisma.post.findMany({
    where: {
      content: { contains: q, mode: 'insensitive' },
      visibility: 'PUBLIC',
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: { select: { headline: true } },
        },
      },
      media: true,
      _count: { select: { reactions: true, comments: true, shares: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  })

  const hasNextPage = posts.length > limit
  const items = hasNextPage ? posts.slice(0, limit) : posts

  return NextResponse.json({
    posts: items,
    nextCursor: hasNextPage ? items[items.length - 1].id : null,
  })
}
