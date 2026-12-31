'use client'
import { useState } from 'react'

interface ImportResult {
  imported: number
  matched: number
  suggestions: { id: string; name: string | null; email: string }[]
  nonMembers: number
  message: string
}

export function ContactsImportButton() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'disabled'>('idle')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState('')

  async function checkEnabled(): Promise<boolean> {
    const res = await fetch('/api/contacts/import')
    const data = await res.json() as { enabled?: boolean }
    return data.enabled === true
  }

  async function handleCSVUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setStatus('loading')
    setError('')
    try {
      const enabled = await checkEnabled()
      if (!enabled) { setStatus('disabled'); return }

      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/contacts/import/csv', { method: 'POST', body: fd })
      const data = await res.json() as ImportResult & { error?: string }
      if (!res.ok) { setError(data.error ?? 'Import failed'); setStatus('idle'); return }
      setResult(data)
      setStatus('done')
    } catch {
      setError('Import failed. Please try again.')
      setStatus('idle')
    }
  }

  async function handleGoogleImport() {
    setStatus('loading')
    setError('')
    try {
      const enabled = await checkEnabled()
      if (!enabled) { setStatus('disabled'); return }

      const res = await fetch('/api/contacts/import/google')
      const data = await res.json() as { authUrl?: string; error?: string }
      if (!res.ok) { setError(data.error ?? 'Failed to start Google import'); setStatus('idle'); return }
      window.location.href = data.authUrl!
    } catch {
      setError('Failed to start Google import')
      setStatus('idle')
    }
  }

  async function handleOutlookImport() {
    setStatus('loading')
    setError('')
    try {
      const enabled = await checkEnabled()
      if (!enabled) { setStatus('disabled'); return }

      const res = await fetch('/api/contacts/import/outlook')
      const data = await res.json() as { authUrl?: string; error?: string }
      if (!res.ok) { setError(data.error ?? 'Failed to start Outlook import'); setStatus('idle'); return }
      window.location.href = data.authUrl!
    } catch {
      setError('Failed to start Outlook import')
      setStatus('idle')
    }
  }

  if (status === 'disabled') {
    return <p className="text-sm text-gray-500">Contacts import is currently unavailable.</p>
  }

  if (status === 'done' && result) {
    return (
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <p className="text-green-800 font-medium">{result.message}</p>
        <p className="text-sm text-gray-600 mt-1">
          {result.imported} contacts scanned · {result.matched} on this network
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700">Grow your network by importing contacts</p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleGoogleImport}
          disabled={status === 'loading'}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-full text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          {/* Google logo */}
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Import from Google
        </button>
        <button
          onClick={handleOutlookImport}
          disabled={status === 'loading'}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-full text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          {/* Outlook logo */}
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="#0078d4">
            <path d="M7.88 12.04q0 .45-.11.87-.1.41-.33.74-.22.33-.58.52-.37.2-.87.2t-.85-.2q-.35-.21-.57-.55-.22-.33-.33-.75-.1-.42-.1-.86t.1-.87q.1-.43.34-.76.22-.34.59-.54.36-.2.87-.2t.86.2q.35.2.57.53.22.34.33.77.1.43.1.9zm7.28-7.38q.15.5.2 1.02.07.55.07 1.12v6.44q0 .56-.07 1.1-.07.52-.2 1.02-.14.5-.37.93-.22.44-.5.8-.3.36-.67.63-.36.27-.79.44-.43.18-.93.18h-.01q-.5 0-.94-.18-.42-.17-.77-.44-.35-.27-.65-.63-.3-.36-.53-.8-.22-.43-.35-.93-.13-.5-.2-1.02-.07-.54-.07-1.1V6.8q0-.57.07-1.12.07-.52.2-1.02.13-.5.35-.93.23-.44.53-.8.3-.36.65-.63.35-.27.77-.44.44-.18.94-.18h.01q.5 0 .93.18.43.17.79.44.37.27.67.63.28.36.5.8.23.43.37.93zm-1.78 6.82q0-.38-.07-.7-.07-.33-.2-.58-.13-.27-.31-.44-.18-.18-.43-.27-.25-.1-.54-.1-.3 0-.55.1-.25.09-.43.27-.18.17-.3.44-.13.25-.2.58-.07.32-.07.7v.06q0 .37.07.7.07.32.2.57.12.27.3.44.18.18.43.27.25.1.55.1.29 0 .54-.1.25-.09.43-.27.18-.17.31-.44.13-.25.2-.57.07-.33.07-.7v-.06zM24 12q0 2.47-.9 4.64-1 2.17-2.7 3.77-1.7 1.6-4 2.53-2.3.94-4.92.94-2.62 0-4.92-.94t-4-2.53q-1.7-1.6-2.7-3.77Q0 14.47 0 12t.86-4.63q.9-2.17 2.6-3.77 1.7-1.6 3.98-2.53Q9.74 0 12.36 0q2.62 0 4.92.94 2.3.93 4 2.53 1.7 1.6 2.7 3.77.9 2.17.9 4.76z"/>
          </svg>
          Import from Outlook
        </button>
        <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-full text-sm hover:bg-gray-50 cursor-pointer">
          {/* Upload icon */}
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
          </svg>
          Upload CSV
          <input type="file" accept=".csv" className="hidden" onChange={handleCSVUpload} disabled={status === 'loading'} />
        </label>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {status === 'loading' && <p className="text-sm text-gray-500">Processing...</p>}
    </div>
  )
}
