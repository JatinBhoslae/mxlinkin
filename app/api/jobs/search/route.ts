import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

// GET /api/jobs/search?q=...&location=...&limit=...&cursor=...
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') ?? searchParams.get('query') ?? ''
  const location = searchParams.get('location')
  const limit = Math.min(Number(searchParams.get('limit') ?? '20'), 50)
  const cursor = searchParams.get('cursor')

  if (!q.trim()) {
    return NextResponse.json({ jobs: [], nextCursor: null })
  }

  const jobs = await prisma.job.findMany({
    where: {
      status: 'OPEN',
      AND: [
        {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { company: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        ...(location ? [{ location: { contains: location, mode: 'insensitive' as const } }] : []),
      ],
    },
    include: {
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  })

  const hasNextPage = jobs.length > limit
  const items = hasNextPage ? jobs.slice(0, limit) : jobs

  return NextResponse.json({
    jobs: items,
    nextCursor: hasNextPage ? items[items.length - 1].id : null,
  })
}
