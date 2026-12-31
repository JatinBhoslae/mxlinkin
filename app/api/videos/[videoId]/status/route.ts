export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

interface Params { params: Promise<{ videoId: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { videoId } = await params

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { id: true, status: true, videoUrl: true, thumbnailUrl: true, userId: true },
  })

  if (!video || video.userId !== session.user.id) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 })
  }

  return NextResponse.json({
    id: video.id,
    status: video.status, // pending | processing | ready | failed
    url: video.status === 'ready' ? video.videoUrl : null,
    thumbnail: video.thumbnailUrl ?? null,
    error: null,
  })
}
