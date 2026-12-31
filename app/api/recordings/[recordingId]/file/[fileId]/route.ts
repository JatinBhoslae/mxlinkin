import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/prisma'
import { recordingDirectory, recordingExtension, recordingFileUrl, recordingUuid } from '@/lib/recording-storage'

export async function GET(request: Request, { params }: { params: Promise<{ recordingId: string; fileId: string }> }) {
  const userId = (await auth())?.user?.id
  if (!userId) return new Response(null, { status: 401 })

  const { recordingId, fileId } = await params
  if (!recordingUuid.test(recordingId) || !recordingUuid.test(fileId)) return new Response(null, { status: 404 })

  const recording = await prisma.recording.findUnique({
    where: { id: recordingId, uploadedBy: userId, url: recordingFileUrl(recordingId, fileId) },
    select: { mimeType: true, streamId: true },
  })
  if (!recording) return new Response(null, { status: 404 })
  const extension = recordingExtension(recording.mimeType)
  if (!extension) return new Response(null, { status: 404 })

  // Recordings are created at runtime and do not belong in the build trace.
  const filepath = join(/* turbopackIgnore: true */ recordingDirectory, `${fileId}.${extension}`)
  const file = await stat(/* turbopackIgnore: true */ filepath).catch(() => null)
  if (!file?.isFile() || !file.size) return new Response(null, { status: 404 })

  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, no-store',
    'Content-Type': recording.mimeType,
    'Content-Disposition': `inline; filename="live-recording-${recording.streamId}.${extension}"`,
    'X-Content-Type-Options': 'nosniff',
  })
  const range = request.headers.get('range')
  let start = 0
  let end = file.size - 1
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (match) {
      if (match[1]) {
        start = Number(match[1])
        if (match[2]) end = Math.min(end, Number(match[2]))
      } else if (match[2]) {
        start = Math.max(0, file.size - Number(match[2]))
      }
    }
    if (!match || (!match[1] && !match[2]) || start > end) {
      headers.set('Content-Range', `bytes */${file.size}`)
      return new Response(null, { status: 416, headers })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${file.size}`)
  }
  headers.set('Content-Length', String(end - start + 1))
  const stream = Readable.toWeb(createReadStream(/* turbopackIgnore: true */ filepath, { start, end })) as ReadableStream<Uint8Array>
  return new Response(stream, { status: range ? 206 : 200, headers })
}
