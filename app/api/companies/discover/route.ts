import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const limit = Math.min(Number(searchParams.get('limit') ?? '20'), 50)
  const cursor = searchParams.get('cursor')

  const followedIds = await prisma.companyFollower.findMany({
    where: { userId: session.user.id },
    select: { companyId: true },
  })
  const excludeIds = followedIds.map((f) => f.companyId)

  const companies = await prisma.company.findMany({
    where: {
      id: { notIn: excludeIds },
    },
    include: {
      _count: {
        select: { followers: true, jobs: true },
      },
    },
    orderBy: [{ followers: { _count: 'desc' } }, { createdAt: 'desc' }],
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
