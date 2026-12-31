import { join } from 'node:path'

export const recordingDirectory = join(process.cwd(), '.runtime', 'recordings')
export const recordingUuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

export function recordingFileUrl(recordingId: string, fileId: string) {
  return `/api/recordings/${recordingId}/file/${fileId}`
}

export function recordingExtension(mimeType: string) {
  if (mimeType === 'video/webm') return 'webm'
  if (mimeType === 'video/mp4') return 'mp4'
  return null
}
