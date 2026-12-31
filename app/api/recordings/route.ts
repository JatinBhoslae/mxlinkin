import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const recordingFilters = z.object({
  streamType: z.enum(['event', 'course', 'broadcast']).optional(),
  streamId: z.guid().optional(),
})

/**
 * GET /api/recordings
 * Query params:
 *  - streamType: 'event' | 'course' | 'broadcast' (optional)
 *  - streamId: string (optional)
 */
export async function GET(request: NextRequest) {
  try {
    const userId = (await auth())?.user?.id

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const filters = recordingFilters.safeParse({
      streamType: searchParams.get('streamType') ?? undefined,
      streamId: searchParams.get('streamId') ?? undefined,
    })
    if (!filters.success) {
      return NextResponse.json(
        { error: 'Invalid recording filter', field: filters.error.issues[0]?.path[0] },
        { status: 400 },
      )
    }
    const { streamType, streamId } = filters.data

    const recordings = await prisma.recording.findMany({
      where: {
        ...(streamType ? { streamType } : {}),
        ...(streamId ? { streamId } : {}),
        OR: [{ streamType: { not: 'broadcast' } }, { uploadedBy: userId }],
      },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json({ recordings })
  } catch (error) {
    console.error('Failed to fetch recordings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch recordings' },
      { status: 500 }
    )
  }
}
