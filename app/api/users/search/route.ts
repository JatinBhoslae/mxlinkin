import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/users/search?q=
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    if (q.length < 2) return NextResponse.json({ users: [] })

    const users = await prisma.user.findMany({
      where: {
        name: { contains: q, mode: 'insensitive' }
      },

      select: { id: true, name: true, image: true, email: true },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('User search error:', error)
    return NextResponse.json(
        { error: 'Failed to search users' },
        { status: 500 })
  }
}
