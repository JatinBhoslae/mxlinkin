'use client'
import { useState, useRef } from 'react'

type VideoStatus = 'pending' | 'processing' | 'ready' | 'failed'
type Phase = 'idle' | 'uploading' | 'polling' | 'done' | 'error' | 'disabled'

interface Props {
  onVideoReady?: (videoId: string, url: string) => void
}

export function VideoUploadButton({ onVideoReady }: Props) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')
  const [videoId, setVideoId] = useState<string | null>(null)
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const phaseRef = useRef<Phase>('idle')

  function updatePhase(next: Phase) {
    phaseRef.current = next
    setPhase(next)
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    updatePhase('uploading')
    setProgress(0)
    setErrorMsg('')

    try {
      const fd = new FormData()
      fd.append('video', file)
      fd.append('context', 'post')

      // Upload
      const uploadRes = await fetch('/api/videos/upload', { method: 'POST', body: fd })
      const uploadData = await uploadRes.json()

      if (!uploadRes.ok) {
        if (uploadData.enabled === false) { updatePhase('disabled'); return }
        setErrorMsg(uploadData.error || 'Upload failed')
        updatePhase('error')
        return
      }

      const id: string = uploadData.id
      setVideoId(id)
      setProgress(50)

      // Trigger processing
      await fetch(`/api/videos/${id}/process`, { method: 'POST' })
      updatePhase('polling')

      // Poll for status every 2 s
      pollingIntervalRef.current = setInterval(async () => {
        const statusRes = await fetch(`/api/videos/${id}/status`)
        const statusData: { status: VideoStatus; url?: string; error?: string } = await statusRes.json()

        if (statusData.status === 'ready') {
          clearInterval(pollingIntervalRef.current!)
          updatePhase('done')
          setProgress(100)
          if (statusData.url && onVideoReady) onVideoReady(id, statusData.url)
        } else if (statusData.status === 'failed') {
          clearInterval(pollingIntervalRef.current!)
          setErrorMsg(statusData.error || 'Processing failed')
          updatePhase('error')
        }
      }, 2000)

      // Timeout after 5 minutes
      setTimeout(() => {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current)
          if (phaseRef.current === 'polling') {
            setErrorMsg('Processing timed out. Please try again.')
            updatePhase('error')
          }
        }
      }, 5 * 60 * 1000)
    } catch {
      setErrorMsg('An unexpected error occurred')
      updatePhase('error')
    }
  }

  if (phase === 'disabled') {
    return <p className="text-sm text-gray-500">Video uploads are currently unavailable.</p>
  }

  if (phase === 'done') {
    return (
      <div className="flex items-center gap-2 text-green-700">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span className="text-sm font-medium">Video ready</span>
        <button
          onClick={() => { updatePhase('idle'); setVideoId(null); setProgress(0) }}
          className="text-xs text-gray-500 underline ml-2"
        >
          Upload another
        </button>
      </div>
    )
  }

  if (phase === 'uploading' || phase === 'polling') {
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
          </svg>
          {phase === 'uploading' ? 'Uploading…' : 'Processing video…'}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-1.5">
          <div
            className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        {videoId && <p className="text-xs text-gray-400">ID: {videoId}</p>}
      </div>
    )
  }

  if (phase === 'error') {
    return (
      <div className="flex items-center gap-2">
        <p className="text-sm text-red-600">{errorMsg}</p>
        <button onClick={() => updatePhase('idle')} className="text-xs text-blue-600 underline">
          Retry
        </button>
      </div>
    )
  }

  return (
    <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-full text-sm hover:bg-gray-50 cursor-pointer">
      <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 10l4.553-2.069A1 1 0 0121 8.868V15.132a1 1 0 01-1.447.9L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"
        />
      </svg>
      Add video
      <input
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={handleFileChange}
      />
    </label>
  )
}
