import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const adminEntries = await prisma.companyAdmin.findMany({
    where: { userId: session.user.id },
    include: {
      company: {
        include: {
          _count: {
            select: { followers: true, jobs: true, posts: true },
          },
        },
      },
    },
    orderBy: { addedAt: 'desc' },
  })

  const companies = adminEntries.map((entry) => ({
    ...entry.company,
    role: entry.role,
  }))

  return NextResponse.json(companies)
}
