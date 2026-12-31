export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { join } from 'path'
import { unlink } from 'fs/promises'
import { existsSync } from 'fs'

interface Params { params: Promise<{ videoId: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { videoId } = await params

  const video = await prisma.video.findUnique({ where: { id: videoId } })
  if (!video) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 })
  }
  if (video.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json(video)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { videoId } = await params

  const video = await prisma.video.findUnique({ where: { id: videoId } })
  if (!video) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 })
  }
  if (video.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Delete the raw local file if it was stored via the upload pipeline
  if (video.videoUrl?.startsWith('/api/videos/serve/')) {
    const filename = video.videoUrl.replace('/api/videos/serve/', '')
    const filePath = join(process.cwd(), '.runtime', 'videos', 'raw', filename)
    if (existsSync(filePath)) {
      await unlink(filePath).catch(() => {})
    }
  }

  await prisma.video.delete({ where: { id: videoId } })
  return NextResponse.json({ success: true })
}
