export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isVideoProcessingEnabled, getFeatureFlags } from '@/lib/feature-flags'
import { prisma } from '@/lib/db'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'

// POST — multipart video upload
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isVideoProcessingEnabled()) {
    return NextResponse.json({
      error: 'Video processing is currently disabled',
      enabled: false,
      message: 'Video uploads will be available soon',
    }, { status: 503 })
  }

  const flags = getFeatureFlags()
  const maxSizeBytes = (flags.videoProcessing?.maxFileSizeMB ?? 500) * 1024 * 1024
  const acceptedFormats: string[] = flags.videoProcessing?.acceptedFormats ?? [
    'video/mp4',
    'video/webm',
    'video/quicktime',
  ]

  try {
    const formData = await req.formData()
    const file = formData.get('video') as File | null
    const context = (formData.get('context') as string | null) ?? 'post'

    if (!file) {
      return NextResponse.json({ error: 'No video file provided' }, { status: 400 })
    }
    if (!acceptedFormats.includes(file.type)) {
      return NextResponse.json({
        error: `Unsupported format. Accepted: ${acceptedFormats.join(', ')}`,
      }, { status: 400 })
    }
    if (file.size > maxSizeBytes) {
      return NextResponse.json({
        error: `File too large. Maximum: ${flags.videoProcessing?.maxFileSizeMB ?? 500}MB`,
      }, { status: 400 })
    }

    const videoId = randomUUID()
    const ext = file.name.split('.').pop() ?? 'mp4'
    const filename = `${videoId}.${ext}`
    // Pre-set the serve URL — used as videoUrl once the file is processed/ready
    const serveUrl = `/api/videos/serve/${filename}`

    // Save raw file to local storage
    const storageDir = join(process.cwd(), '.runtime', 'videos', 'raw')
    await mkdir(storageDir, { recursive: true })
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(join(storageDir, filename), buffer)

    // Create Video record using the existing Prisma model.
    // videoUrl stores the serve URL; title stores the upload context.
    const video = await prisma.video.create({
      data: {
        id: videoId,
        userId: session.user.id,
        videoUrl: serveUrl,
        title: context,
        fileSize: file.size,
        status: 'pending',
      },
    })

    return NextResponse.json({
      id: video.id,
      status: video.status,
      message: 'Video uploaded successfully. Processing will begin shortly.',
    }, { status: 201 })
  } catch (error) {
    console.error('Video upload error:', error)
    return NextResponse.json({ error: 'Failed to upload video' }, { status: 500 })
  }
}

// GET — list the current user's uploaded videos
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isVideoProcessingEnabled()) {
    return NextResponse.json({ enabled: false, videos: [] })
  }

  const { searchParams } = new URL(req.url)
  const context = searchParams.get('context')

  const videos = await prisma.video.findMany({
    where: {
      userId: session.user.id,
      ...(context ? { title: context } : {}),
    },
    select: {
      id: true,
      status: true,
      videoUrl: true,
      thumbnailUrl: true,
      title: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return NextResponse.json({
    videos: videos.map(v => ({
      id: v.id,
      status: v.status,
      context: v.title,
      url: v.status === 'ready' ? v.videoUrl : null,
      thumbnail: v.thumbnailUrl ?? null,
      createdAt: v.createdAt.toISOString(),
    })),
  })
}
