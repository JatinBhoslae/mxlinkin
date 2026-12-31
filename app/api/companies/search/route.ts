import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

// GET /api/companies/search?q=...&limit=...&cursor=...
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
    return NextResponse.json({ companies: [], nextCursor: null })
  }

  const companies = await prisma.company.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { tagline: { contains: q, mode: 'insensitive' } },
        { industry: { contains: q, mode: 'insensitive' } },
      ],
    },
    include: {
      _count: { select: { followers: true, jobs: true } },
    },
    orderBy: { followers: { _count: 'desc' } },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  })

  const hasNextPage = companies.length > limit
  const items = hasNextPage ? companies.slice(0, limit) : companies

  return NextResponse.json({
    companies: items,
    nextCursor: hasNextPage ? items[items.length - 1].id : null,
  })
}
