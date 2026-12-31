import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    const savedCandidates = await prisma.savedCandidate.findMany({
      where: { recruiterId: session.user.id },

      select: {
        id: true,
        savedAt: true,
        notes: true,
        candidate: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                bio: true,
                location: true,
                experiences: {
                  select: {
                    title: true,
                    company: true,
                    startDate: true,
                    endDate: true,
                    isCurrent: true
                  },

                  orderBy: { startDate: 'desc' },
                  take: 2
                },
                skills: {
                  select: {
                    name: true
                  },
                  take: 8
                }
              }
            }
          }
        }
      },
      orderBy: { savedAt: 'desc' },
      take: limit
    });

    const total = await prisma.savedCandidate.count({
      where: { recruiterId: session.user.id }
    })

    return NextResponse.json({
      candidates: savedCandidates,
      total,
      hasMore: offset + limit < total
    })
  } catch (error) {
    console.error('Error fetching saved candidates:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { candidateId, notes } = await request.json()

    if (!candidateId) {
      return NextResponse.json(
        { error: 'candidateId is required' },
        { status: 400 })
    }

    // Check if candidate exists
    const candidate = await prisma.user.findUnique({ where: { id: candidateId } })
    if (!candidate) {
      return NextResponse.json(
        { error: 'Candidate not found' },
        { status: 404 })
    }

    // Check if already saved
    const existing = await prisma.savedCandidate.findUnique({
      where: {
        candidateId_recruiterId: {
          candidateId,
          recruiterId: session.user.id
        }
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Candidate already saved' },
        { status: 400 })
    }

    const saved = await prisma.savedCandidate.create({
      data: {
        candidateId,
        recruiterId: session.user.id,
        notes: notes || null
      }
    })

    return NextResponse.json(saved, { status: 201 })
  } catch (error) {
    console.error('Error saving candidate:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}
