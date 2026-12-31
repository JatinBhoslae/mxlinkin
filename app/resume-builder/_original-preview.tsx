import { useEffect, useState, type SyntheticEvent } from 'react'
import { resumePdfMimeType, type ResumeOriginalFile } from '@/lib/resume-builder'

const wordPreviewMarkup = `<!doctype html><html><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; font-src data: blob:; style-src 'unsafe-inline'; form-action 'none'"><style>body{margin:0;background:#edf1f5}.docx-wrapper{padding:16px!important}</style></head><body></body></html>`
const frameClass = 'block min-h-[430px] w-full bg-[#edf1f5] lg:h-[calc(100dvh-12rem)]'

function WordPreview({ blob }: { blob: Blob }) {
  const [error, setError] = useState(false)

  async function renderDocument(event: SyntheticEvent<HTMLIFrameElement>) {
    const frame = event.currentTarget
    const document = frame.contentDocument
    if (!document?.body) return
    try {
      const [{ renderAsync }, data] = await Promise.all([import('docx-preview'), blob.arrayBuffer()])
      if (!frame.isConnected || document !== frame.contentDocument) return
      document.addEventListener('click', event => {
        if ((event.target as Element | null)?.closest?.('a')) event.preventDefault()
      })
      await renderAsync(data, document.body, undefined, {
        renderAltChunks: false,
        ignoreLastRenderedPageBreak: false,
        useBase64URL: true,
      })
    } catch {
      if (frame.isConnected) setError(true)
    }
  }

  if (error) return <p role="alert" className="p-5 text-sm text-slate-600">Word preview is unavailable. Download the original to open it in Word.</p>
  return <iframe title="Original Word resume preview" sandbox="allow-same-origin" srcDoc={wordPreviewMarkup} onLoad={renderDocument} className={frameClass} />
}

export function OriginalResumePreview({ file, uploadedFile, resumeId }: {
  file?: ResumeOriginalFile
  uploadedFile?: File
  resumeId?: string
}) {
  const [preview, setPreview] = useState<{ blob: Blob; url?: string } | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!file) return
    const controller = new AbortController()
    let objectUrl: string | undefined

    async function load(mimeType: ResumeOriginalFile['mimeType']) {
      const source = uploadedFile || await fetch(`/api/resume/generated/${resumeId}/original`, {
        cache: 'no-store', signal: controller.signal,
      }).then(response => {
        if (!response.ok) throw new Error('Original resume unavailable')
        return response.blob()
      })
      if (controller.signal.aborted || !source) return
      const blob = source.slice(0, source.size, mimeType)
      if (mimeType === resumePdfMimeType) objectUrl = URL.createObjectURL(blob)
      setPreview({ blob, url: objectUrl })
    }

    void load(file.mimeType).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [file, uploadedFile, resumeId])

  if (!file) return <p className="p-5 text-sm text-slate-600">Upload a PDF or DOCX to see its original layout.</p>
  if (error) return <p role="alert" className="p-5 text-sm text-slate-600">The original file could not be loaded.</p>
  if (!preview) return <p role="status" className="p-5 text-sm text-slate-600">Loading the original resume…</p>

  return preview.url
    ? <iframe title="Original PDF resume preview" src={`${preview.url}#toolbar=0&navpanes=0&view=FitH`} className={frameClass} />
    : <WordPreview blob={preview.blob} />
}
