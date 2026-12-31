import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const query = (searchParams.get('q') || '').trim()
  const limit = Math.max(1, Math.min(Number.parseInt(searchParams.get('limit') || '20', 10), 50))

  const users = await prisma.user.findMany({
    where: {
      id: { not: session.user.id },
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } },
              { profile: { headline: { contains: query, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    take: limit,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      image: true,
      profile: {
        select: {
          headline: true,
          location: true,
          openToWork: true,
          experiences: {
            select: { title: true, company: true },
            where: { isCurrent: true },
            take: 1,
          },
          skills: {
            select: { name: true },
            take: 8,
          },
        },
      },
    },
  })

  return NextResponse.json(
    users.map((user) => ({
      id: user.id,
      name: user.name || 'Candidate',
      profileImage: user.image,
      headline: user.profile?.headline,
      location: user.profile?.location,
      currentCompany: user.profile?.experiences?.[0]?.company,
      currentTitle: user.profile?.experiences?.[0]?.title,
      skills: user.profile?.skills?.map((skill) => skill.name) ?? [],
      yearsExperience: 0,
      isOpenToWork: Boolean(user.profile?.openToWork),
      isPremium: false,
      connectionDegree: 0,
    }))
  )
}
