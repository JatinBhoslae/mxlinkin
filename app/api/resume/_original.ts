import { maxResumeFileBytes, originalResumeMimeType, resumePdfMimeType, type ResumeOriginalFile } from '@/lib/resume-builder'

export async function readOriginalResume(file: File) {
  const name = file.name.split(/[\\/]/).pop()?.replace(/[\p{Cc}]/gu, '').slice(-200)
  const mimeType = name && originalResumeMimeType(name)
  if (!name || !mimeType || file.size < 4) {
    return { error: 'Choose a valid PDF or DOCX file.', status: 400 } as const
  }
  if (file.size > maxResumeFileBytes) {
    return { error: 'Choose a file under 7 MB.', status: 413 } as const
  }
  const bytes = Buffer.from(await file.arrayBuffer())
  const validFormat = mimeType === resumePdfMimeType
    ? bytes.subarray(0, 1024).includes('%PDF-')
    : bytes.readUInt32LE(0) === 0x04034b50
  if (!validFormat) return { error: 'The file does not match its PDF or DOCX extension.', status: 400 } as const

  return { file: { name, mimeType }, bytes }
}

export function originalResumeResponse({ file, bytes }: { file: ResumeOriginalFile; bytes: Uint8Array }) {
  const extension = file.mimeType === resumePdfMimeType ? 'pdf' : 'docx'
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="resume.${extension}"; filename*=UTF-8''${encodeURIComponent(file.name.toWellFormed()).replace(/['()]/g, character => `%${character.charCodeAt(0).toString(16)}`)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
