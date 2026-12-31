import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/prisma'
import { recordingDirectory, recordingExtension, recordingFileUrl, recordingUuid } from '@/lib/recording-storage'

export async function POST(request: Request) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Sign in to save your recording.' }, { status: 401 })

  try {
    const formData = await request.formData().catch(() => null)
    const file = formData?.get('recording')
    const streamType = formData?.get('streamType')
    const rawStreamId = formData?.get('streamId')
    const recordingId = formData?.get('recordingId')

    if (!(file instanceof File) || !file.size || typeof rawStreamId !== 'string' ||
      (streamType !== 'broadcast' && streamType !== 'event' && streamType !== 'course')) {
      return NextResponse.json({ error: 'Missing or invalid recording fields.' }, { status: 400 })
    }
    const isBroadcast = streamType === 'broadcast'
    const streamId = rawStreamId.replace(new RegExp(`^${streamType}-`), '').toLowerCase()
    if (!recordingUuid.test(streamId) ||
      (isBroadcast && (typeof recordingId !== 'string' || !recordingUuid.test(recordingId)))) {
      return NextResponse.json({ error: 'Invalid recording or stream ID.' }, { status: 400 })
    }

    const mimeType = file.type.split(';')[0].trim() || 'video/webm'
    const extension = recordingExtension(mimeType)
    if (!extension) return NextResponse.json({ error: 'Recordings must be WebM or MP4 videos.' }, { status: 415 })
    if (file.size > 2_147_483_647) return NextResponse.json({ error: 'This recording is too large to save.' }, { status: 413 })

    const id = isBroadcast && typeof recordingId === 'string' ? recordingId.toLowerCase() : randomUUID()
    const existingUpload = async () => {
      const existing = await prisma.recording.findUnique({ where: { id } })
      if (!existing) return null
      if (existing.uploadedBy !== userId || existing.streamId !== streamId || existing.streamType !== streamType) {
        return NextResponse.json({ error: 'This recording ID is already in use.' }, { status: 409 })
      }
      return NextResponse.json({ success: true, id: existing.id, url: existing.url })
    }

    const titleField = formData?.get('title')
    let title = typeof titleField === 'string' && titleField.trim() ? titleField.trim() : `${streamType} recording`
    if (isBroadcast) {
      const existing = await existingUpload()
      if (existing) return existing

      const broadcast = await prisma.browserBroadcast.findUnique({
        where: { id: streamId }, select: { title: true, startedAt: true },
      })
      if (!broadcast?.startedAt) return NextResponse.json({ error: 'This live stream was not found.' }, { status: 404 })
      title = broadcast.title
    }

    const durationField = formData?.get('duration')
    const duration = typeof durationField === 'string' && durationField.trim() ? Number(durationField) : null
    if (duration !== null && (!Number.isInteger(duration) || duration < 0 || duration > 2_147_483_647)) {
      return NextResponse.json({ error: 'Invalid recording duration.' }, { status: 400 })
    }

    const fileId = randomUUID()
    const directory = isBroadcast ? recordingDirectory : join(process.cwd(), 'public', 'recordings')
    const filename = `${fileId}.${extension}`
    const filepath = join(/* turbopackIgnore: true */ directory, filename)
    await mkdir(directory, { recursive: true })

    try {
      await writeFile(filepath, Buffer.from(await file.arrayBuffer()))
      const url = isBroadcast ? recordingFileUrl(id, fileId) : `/recordings/${filename}`
      const recording = await prisma.recording.create({
        data: { id, streamId, streamType, title, url, duration, fileSize: file.size, mimeType, uploadedBy: userId },
      })
      return NextResponse.json({ success: true, id: recording.id, url: recording.url })
    } catch (error) {
      await unlink(filepath).catch(() => {})
      if (isBroadcast && typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        const existing = await existingUpload()
        if (existing) return existing
      }
      throw error
    }
  } catch (error) {
    console.error('Could not save recording:', error)
    return NextResponse.json({ error: 'Could not save the recording. Try again.' }, { status: 500 })
  }
}
