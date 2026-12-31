export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isVideoProcessingEnabled } from '@/lib/feature-flags'
import { prisma } from '@/lib/db'
import { CloudinaryIntegration, isCloudinaryConfigured } from '@/lib/cdn-streaming'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'

interface Params { params: Promise<{ videoId: string }> }

export async function POST(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isVideoProcessingEnabled()) {
    return NextResponse.json({
      error: 'Video processing is currently disabled',
      enabled: false,
    }, { status: 503 })
  }

  const { videoId } = await params

  const video = await prisma.video.findUnique({ where: { id: videoId } })
  if (!video || video.userId !== session.user.id) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 })
  }

  // Mark as processing
  await prisma.video.update({ where: { id: videoId }, data: { status: 'processing' } })

  // If Mux credentials are configured, hand off to Mux
  if (process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET) {
    return NextResponse.json({
      id: videoId,
      status: 'processing',
      provider: 'mux',
      message: 'Queued for Mux processing',
    })
  }

  // If Cloudinary is configured, upload the raw file and promote the CDN URL.
  if (isCloudinaryConfigured()) {
    try {
      const filename = video.videoUrl.startsWith('/api/videos/serve/')
        ? video.videoUrl.replace('/api/videos/serve/', '')
        : null
      const filePath = filename
        ? join(process.cwd(), '.runtime', 'videos', 'raw', filename)
        : null

      if (!filePath || !existsSync(filePath)) {
        throw new Error('Local video file is missing')
      }

      if (!filename) {
        throw new Error('Video filename is missing')
      }

      const buffer = await readFile(filePath)
      const cloudinary = new CloudinaryIntegration({
        cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
        apiKey: process.env.CLOUDINARY_API_KEY!,
        apiSecret: process.env.CLOUDINARY_API_SECRET!,
        uploadPrefix: process.env.CLOUDINARY_UPLOAD_PREFIX,
      })
      const uploaded = await cloudinary.uploadVideo({
        buffer,
        fileName: filename,
        publicId: `mxlinkin/videos/${videoId}`,
        assetFolder: 'mxlinkin/videos',
      })

      await prisma.video.update({
        where: { id: videoId },
        data: {
          status: 'ready',
          videoUrl: uploaded.secureUrl,
          thumbnailUrl: uploaded.thumbnailUrl,
          duration: uploaded.duration ?? undefined,
          fileSize: uploaded.bytes,
        },
      })

      return NextResponse.json({
        id: videoId,
        status: 'ready',
        provider: 'cloudinary',
        url: uploaded.secureUrl,
        thumbnail: uploaded.thumbnailUrl,
        message: 'Video uploaded to Cloudinary and is ready',
      })
    } catch (error) {
      await prisma.video.update({ where: { id: videoId }, data: { status: 'failed' } })
      return NextResponse.json({
        id: videoId,
        status: 'failed',
        provider: 'cloudinary',
        error: error instanceof Error ? error.message : 'Cloudinary processing failed',
      }, { status: 500 })
    }
  }

  // If partially-configured Cloudinary env is present, fail explicitly.
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    await prisma.video.update({ where: { id: videoId }, data: { status: 'failed' } })
    return NextResponse.json({
      id: videoId,
      status: 'failed',
      provider: 'cloudinary',
      error: 'Cloudinary is missing CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET',
    }, { status: 500 })
  }

  // No external provider — serve directly from local storage (dev mode)
  await prisma.video.update({ where: { id: videoId }, data: { status: 'ready' } })

  return NextResponse.json({
    id: videoId,
    status: 'ready',
    url: video.videoUrl,
    provider: 'local',
    message: 'Video is ready (local storage)',
  })
}
