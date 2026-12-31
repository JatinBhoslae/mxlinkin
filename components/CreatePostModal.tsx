'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import {
  X,
  Image as ImageIcon,
  FileText,
  BarChart3,
  Video,
  Clock,
  Sparkles,
  AtSign,
  Smile,
  Globe,
  ChevronDown,
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { enqueueOfflineAction } from '@/lib/offlineActionQueue'
import CreatePollModal from '@/components/Feed/CreatePollModal'
import { EmojiPicker } from '@/components/EmojiPicker'

interface CreatePostModalProps {
  isOpen: boolean
  onClose: () => void
  userImage?: string | null
  userName?: string | null
  companyId?: string
  onPostCreated?: (post: Record<string, unknown>) => void
}

interface UploadedMedia {
  id: string
  url: string
  mimeType: string
  size: number
  fileType: string
  filename: string
}

type Visibility = 'PUBLIC' | 'CONNECTIONS' | 'PRIVATE'

const VISIBILITY_OPTIONS: Array<{ value: Visibility; label: string; hint: string }> = [
  { value: 'PUBLIC', label: 'Anyone', hint: 'Anyone on or off LinkedIn' },
  { value: 'CONNECTIONS', label: 'Connections only', hint: 'Reach out to your connections' },
  { value: 'PRIVATE', label: 'Only me', hint: 'Only you can see this post' },
]

// QA remediation (CreatePostModal): shared personal composer, draft persistence and collaboration invitations.
export function CreatePostModal({ isOpen, onClose, userImage, userName, companyId, onPostCreated }: CreatePostModalProps) {
  useSession()
  const router = useRouter()
  const [content, setContent] = useState('')
  const [collaborators,setCollaborators]=useState<Array<{id:string;name:string|null}>>([])
  const [collabQuery,setCollabQuery]=useState('')
  const [collabResults,setCollabResults]=useState<Array<{id:string;name:string|null}>>([])
  const [collabOpen,setCollabOpen]=useState(false)
  // QA: suggest accepted connections for consent-based public post collaboration.
  useEffect(()=>{if(!isOpen||!collabOpen||companyId||!collabQuery.trim()){setCollabResults([]);return;}const c=new AbortController();const timer=setTimeout(()=>{fetch(`/api/posts/collaborations?mode=connections&q=${encodeURIComponent(collabQuery)}`,{signal:c.signal}).then(r=>r.ok?r.json():{users:[]}).then(d=>{if(!c.signal.aborted)setCollabResults(d.users||[])}).catch(()=>{})},250);return()=>{clearTimeout(timer);c.abort()}},[isOpen,collabOpen,companyId,collabQuery])
  const [draftAvailable, setDraftAvailable] = useState(false)
  const [draftError, setDraftError] = useState('')
  const [draftBusy, setDraftBusy] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [loadedDraft, setLoadedDraft] = useState(false)
  const closeRef = useRef<() => void>(() => {})
  useEffect(() => {
    if (!isOpen || companyId) return
    let cancelled = false
    fetch('/api/posts/draft', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => { if (!cancelled) setDraftAvailable(Boolean(data?.draft)) }).catch(() => {})
    return () => { cancelled = true }
  }, [isOpen, companyId])

  const [visibility, setVisibility] = useState<Visibility>('PUBLIC')
  const [isVisibilityOpen, setIsVisibilityOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isScheduling, setIsScheduling] = useState(false)
  const [scheduledFor, setScheduledFor] = useState('')
  const [isLoadingAi, setIsLoadingAi] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([])
  const [mentionResults, setMentionResults] = useState<Array<{ id: string; name: string | null; image: string | null }>>([])
  const [mentionQuery, setMentionQuery] = useState('')
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>([])
  const [isUploadingMedia, setIsUploadingMedia] = useState(false)
  const [mediaError, setMediaError] = useState<string | null>(null)
  const [isPollModalOpen, setIsPollModalOpen] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const documentInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const canSubmit = useMemo(() => {
    if (isUploadingMedia) return false
    if (!content.trim()) return false
    if (!isScheduling) return true
    if (!scheduledFor) return false

    const scheduledDate = new Date(scheduledFor)
    return scheduledDate.getTime() > Date.now()
  }, [content, isScheduling, scheduledFor, isUploadingMedia])

  const insertEmoji = (emoji: string) => {
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? content.length
    const end = textarea?.selectionEnd ?? start
    const nextContent = `${content.slice(0, start)}${emoji}${content.slice(end)}`

    setContent(nextContent)
    if (textarea) {
      requestAnimationFrame(() => {
        textarea.focus()
        const cursor = start + emoji.length
        textarea.setSelectionRange(cursor, cursor)
      })
    }
  }

  // Keep textarea auto-grown to fit the content
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.max(textarea.scrollHeight, 160)}px`
  }, [content])

  // Close on Escape + lock background scroll while open
  useEffect(() => {
    if (!isOpen) return

    // QA remediation (handleKeyDown): shared personal composer, draft persistence and collaboration invitations.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (confirmClose) setConfirmClose(false)
        else closeRef.current()
      }
    }
    document.addEventListener('keydown', handleKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, onClose, confirmClose])

  // Focus the composer each time the modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => textareaRef.current?.focus(), 50)
      return () => window.clearTimeout(timer)
    }
  }, [isOpen])


  const detectMentionQuery = (value: string) => {
    const match = value.match(/(?:^|\s)@([a-zA-Z0-9_]*)$/)
    return match ? match[1] : ''
  }

  const fetchMentionResults = async (query: string) => {
    if (!query) {
      setMentionResults([])
      return
    }

    try {
      const response = await fetch(`/api/mentions/search?q=${encodeURIComponent(query)}&limit=8`)
      if (!response.ok) return
      const data = await response.json()
      setMentionResults(data.users || [])
    } catch (error) {
      console.error('Failed to fetch mention suggestions:', error)
    }
  }

  const applyMention = (name: string) => {
    const next = content.replace(/(?:^|\s)@[a-zA-Z0-9_]*$/, (raw) => {
      const leadingSpace = raw.startsWith(' ') ? ' ' : ''
      return `${leadingSpace}@${name.replace(/\s+/g, '_')} `
    })

    setContent(next)
    setMentionQuery('')
    setMentionResults([])
    textareaRef.current?.focus()
  }

  const getAiSuggestions = async () => {
    if (!content.trim()) return

    setIsLoadingAi(true)
    try {
      const response = await fetch('/api/messaging/ai/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageContent: content }),
      })

      if (!response.ok) {
        setAiSuggestions([])
        return
      }

      const data = await response.json()
      setAiSuggestions(data.suggestions || [])
    } catch (error) {
      console.error('Failed to get AI suggestions:', error)
      setAiSuggestions([])
    } finally {
      setIsLoadingAi(false)
    }
  }

  const uploadFiles = async (files: FileList, fileType: 'image' | 'video' | 'document') => {
    if (files.length === 0) return

    setIsUploadingMedia(true)
    setMediaError(null)

    try {
      const uploads: UploadedMedia[] = []

      for (const file of Array.from(files)) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('type', fileType)

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const data = await response.json().catch(() => null)
          throw new Error(data?.error || `Failed to upload ${file.name}`)
        }

        const data = await response.json()
        uploads.push({
          id: data.upload.id,
          url: data.upload.filepath,
          mimeType: data.upload.mimeType,
          size: data.upload.size,
          fileType: data.upload.fileType,
          filename: data.upload.filename,
        })
      }

      setUploadedMedia((prev) => [...prev, ...uploads])
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : 'Failed to upload attachment')
    } finally {
      setIsUploadingMedia(false)
    }
  }

  const removeMedia = (id: string) => {
    setUploadedMedia((prev) => prev.filter((item) => item.id !== id))
  }

  const handleVideoReady = (videoId: string, url: string) => {
    setMediaError(null)
    setUploadedMedia((prev) => [
      ...prev,
      {
        id: videoId,
        url,
        mimeType: 'video/mp4',
        size: 0,
        fileType: 'video',
        filename: `video-${videoId}.mp4`,
      },
    ])
  }

  // QA: reset only after explicit discard, a successful save, or a successful publish.
  const resetAndClose = () => {
    setConfirmClose(false)
    setCollaborators([]); setCollabOpen(false); setCollabQuery("")
    setLoadedDraft(false)
    setVisibility("PUBLIC")
    setDraftError("")
    setContent('')
    setScheduledFor('')
    setIsScheduling(false)
    setIsVisibilityOpen(false)
    setAiSuggestions([])
    setMentionResults([])
    setMentionQuery('')
    setUploadedMedia([])
    setMediaError(null)
    onClose()
  }

  // QA: confirm dismissal without losing work; keep saved drafts account-scoped.
  function requestClose() {
    if (isSubmitting || draftBusy || isUploadingMedia) return
    if (content.trim() || uploadedMedia.length || isScheduling || collaborators.length) setConfirmClose(true)
    else resetAndClose()
  }
  closeRef.current = requestClose
  async function saveDraft() {
    setDraftError(''); setDraftBusy(true)
    try {
      if (draftAvailable && !loadedDraft && !window.confirm('Replace the existing saved draft?')) return
      const res = await fetch('/api/posts/draft', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content, visibility, media: uploadedMedia.map(item=>item.id), collaboratorIds:collaborators.map(c=>c.id), scheduledFor: isScheduling ? scheduledFor : null }) })
      const result = await res.json().catch(()=>null)
      if (!res.ok) throw new Error(result?.error || 'Unable to save draft')
      setDraftAvailable(true); resetAndClose(); window.dispatchEvent(new Event('post-draft:changed'))
    } catch (e) { setDraftError(e instanceof Error ? e.message : 'Unable to save draft') } finally { setDraftBusy(false) }
  }
  async function loadDraft() {
    if ((content.trim() || uploadedMedia.length || collaborators.length) && !confirm('Replace current work with the saved draft?')) return
    try {
      const res = await fetch('/api/posts/draft', { cache: 'no-store' }); const data = await res.json()
      if (!res.ok || !data.draft) throw new Error('Unable to load draft')
      setContent(data.draft.content); setVisibility(data.draft.visibility as Visibility)
      setUploadedMedia(data.draft.media || []); setCollaborators(data.draft.collaborators||[]); setScheduledFor(data.draft.scheduledFor || ''); setIsScheduling(Boolean(data.draft.scheduledFor)); setLoadedDraft(true)
      setDraftError('')
    } catch(e) {setDraftError(e instanceof Error ? e.message : 'Unable to load draft')}
  }
  async function deleteDraft() {
    try { const res = await fetch('/api/posts/draft', { method: 'DELETE' }); if (!res.ok) throw new Error('Unable to delete draft'); setDraftAvailable(false); setLoadedDraft(false) } catch(e) {setDraftError(e instanceof Error ? e.message : 'Unable to delete draft')}
  }
  async function discardCurrent() {
    if (loadedDraft) {
      try {const res = await fetch('/api/posts/draft',{method:'DELETE'}); if (!res.ok) throw new Error('Unable to discard saved draft'); setDraftAvailable(false)} catch(e) {setDraftError(e instanceof Error ? e.message : 'Unable to discard draft'); return}
    }
    resetAndClose()
  }
  // QA remediation (handleSubmit): shared personal composer, draft persistence and collaboration invitations.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!canSubmit || isSubmitting) return
    if (collaborators.length && (isScheduling || visibility !== "PUBLIC" || companyId || !navigator.onLine)) { setDraftError("Collaborations require an online, public personal post without scheduling."); return }

    setIsSubmitting(true)

    try {
      const endpoint = isScheduling
        ? '/api/posts/scheduled'
        : companyId
          ? `/api/companies/${encodeURIComponent(companyId)}/posts`
          : '/api/posts'
      const mediaPayload = uploadedMedia.map((item) => ({
        url: item.url,
        contentType: item.mimeType,
        size: item.size,
        s3Key: item.filename,
      }))
      const payload = isScheduling
        ? {
            content: content.trim(),
            visibility,
            scheduledFor: new Date(scheduledFor).toISOString(),
            media: mediaPayload,
          }
        : companyId
        ? {
            content: content.trim(),
            imageUrl: uploadedMedia.find((item) => item.fileType === 'image')?.url,
          }
        : {
            content: content.trim(),
            visibility,
            media: mediaPayload,
            collaboratorIds: collaborators.map(c=>c.id),
          }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineAction({
          type: isScheduling ? 'schedule_post' : 'create_post',
          endpoint,
          method: 'POST',
          payload,
        })

        const wasScheduling = isScheduling
        resetAndClose()

        if (wasScheduling) {
          router.push('/feed/scheduled')
        }

        alert('You are offline. Your post has been queued and will sync automatically when you reconnect.')
        return
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const newPost = await response.json()
        // QA: remove a resumed draft only after successful publication.
        if (loadedDraft && !companyId) await deleteDraft()
        const wasScheduling = isScheduling
        resetAndClose()

        if (onPostCreated && !wasScheduling) {
          onPostCreated(newPost)
        }

        if (wasScheduling) {
          router.push('/feed/scheduled')
          router.refresh()
          return
        }

        router.refresh()
      } else {
        const error = await response.json()
        if (companyId) alert(error.message || error.error || 'Failed to create post'); else setDraftError(error.message || error.error || 'Failed to create post')
      }
    } catch (error) {
      console.error('Failed to create post:', error)
      if (collaborators.length || uploadedMedia.length) { setDraftError('Could not confirm publication. Check your feed before retrying.'); return }

      const endpoint = isScheduling
        ? '/api/posts/scheduled'
        : companyId
          ? `/api/companies/${encodeURIComponent(companyId)}/posts`
          : '/api/posts'
      const payload = isScheduling
        ? {
            content: content.trim(),
            visibility,
            scheduledFor: new Date(scheduledFor).toISOString(),
          }
        : companyId
          ? {
              content: content.trim(),
              imageUrl: uploadedMedia.find((item) => item.fileType === 'image')?.url,
            }
        : {
            content: content.trim(),
            visibility,
          }

      enqueueOfflineAction({
        type: isScheduling ? 'schedule_post' : 'create_post',
        endpoint,
        method: 'POST',
        payload,
      })

      const wasScheduling = isScheduling
      resetAndClose()

      if (wasScheduling) {
        router.push('/feed/scheduled')
      }

      alert('Network error. Your post has been queued and will sync automatically when possible.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  const visibilityLabel = VISIBILITY_OPTIONS.find((option) => option.value === visibility)?.label ?? 'Anyone'

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-neutral-900/60 transition-opacity"
        onClick={requestClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative flex min-h-full items-start justify-center py-10 px-4" onClick={requestClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create a post"
          className="relative w-full max-w-[580px] rounded-lg bg-white shadow-[0_8px_32px_rgba(0,0,0,0.35)] animate-[fadeIn_150ms_ease-out]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-lg font-semibold text-[#191919]">Create a post</h2>
            <button
              type="button"
              onClick={requestClose}
              className="rounded-full p-1.5 text-[#666666] transition hover:bg-[#f3f2ef] hover:text-[#191919]"
              aria-label="Dismiss"
            >
              <X size={22} />
            </button>
          </div>

          {draftError && <p role="alert" className="px-4 pb-2 text-sm text-red-700">{draftError}</p>}
          {/* Scrollable body */}
          <div ref={scrollRef} className="max-h-[calc(100vh-220px)] overflow-y-auto">
            {/* Author row + visibility dropdown */}
            <div className="relative px-4 pb-2">
              <div className="flex items-center gap-2">
                <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-full">
                  {userImage ? (
                    <Image
                      src={userImage}
                      alt={userName || 'You'}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#70b5f9] to-[#0a66c2] text-lg font-semibold text-white">
                      {(userName?.charAt(0) || 'U').toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#191919]">{userName || 'User'}</p>
                  <button
                    type="button"
                    onClick={() => setIsVisibilityOpen((prev) => !prev)}
                    className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-[#191919] px-2 py-0.5 text-xs font-semibold text-[#191919] transition hover:bg-[#f3f2ef]"
                    aria-expanded={isVisibilityOpen}
                    aria-haspopup="listbox"
                  >
                    {visibility === 'PUBLIC' && <Globe size={12} />}
                    Post to {visibilityLabel}
                    <ChevronDown size={12} />
                  </button>
                  {/* QA: collaborator and saved draft controls sit next to the audience, not in a separate post inbox. */}
                  {!companyId && <button type="button" onClick={()=>setCollabOpen(v=>!v)} aria-expanded={collabOpen} className="ml-1 mt-1 inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold hover:bg-gray-200">Add collaborators{collaborators.length?` (${collaborators.length})`:''}</button>}
                  {!companyId && draftAvailable && <button type="button" onClick={()=>void loadDraft()} className="ml-1 mt-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-blue-700">Draft</button>}
                </div>
              </div>

              {isVisibilityOpen && (
                <div
                  role="listbox"
                  className="absolute left-16 top-14 z-10 w-64 overflow-hidden rounded-lg border border-[#dedede] bg-white shadow-lg"
                >
                  {VISIBILITY_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={visibility === option.value}
                      onClick={() => {
                        setVisibility(option.value)
                        setIsVisibilityOpen(false)
                      }}
                      className={`w-full px-4 py-2.5 text-left transition hover:bg-[#f3f2ef] ${
                        visibility === option.value ? 'bg-[#eef3f8]' : ''
                      }`}
                    >
                      <span className="block text-sm font-semibold text-[#191919]">{option.label}</span>
                      <span className="block text-xs text-[#666666]">{option.hint}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!companyId && collabOpen && <section className="mx-4 mb-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><h3 className="font-semibold">Add collaborators</h3><button type="button" onClick={()=>setCollabOpen(false)} className="text-gray-600">Done</button></div><p className="text-xs text-gray-600 mt-1">Invite up to five connections. They will receive a notification after you publish.</p><input aria-label="Search connections" placeholder="Search by name" value={collabQuery} onChange={e=>setCollabQuery(e.target.value)} className="border border-gray-300 rounded-lg p-2 w-full my-3"/><div className="max-h-44 overflow-y-auto">{collabQuery.trim() && collabResults.filter(u=>!collaborators.some(c=>c.id===u.id)).map(u=><button key={u.id} type="button" disabled={collaborators.length>=5} onClick={()=>{setCollaborators(old=>[...old,u]);setCollabQuery('')}} className="flex items-center gap-2 w-full text-left p-2 rounded hover:bg-gray-100"><span className="bg-blue-100 rounded-full w-8 h-8 grid place-items-center">{u.name?.[0]||'M'}</span>{u.name||'Member'}<span className="ml-auto text-blue-700">Add</span></button>)}</div></section>}
            {!companyId && collaborators.length>0 && <div className="px-4 pb-2 flex flex-wrap gap-2">{collaborators.map(u=><button key={u.id} type="button" className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-sm" onClick={()=>setCollaborators(old=>old.filter(c=>c.id!==u.id))}>{u.name||'Member'} ×</button>)}</div>}
            {/* Content editor */}
            <form id="create-post-form" onSubmit={handleSubmit}>
              <div className="px-4">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => {
                    const nextValue = e.target.value
                    setContent(nextValue)

                    const nextMentionQuery = detectMentionQuery(nextValue)
                    setMentionQuery(nextMentionQuery)
                    void fetchMentionResults(nextMentionQuery)
                  }}
                  placeholder="What do you want to talk about?"
                  className="w-full resize-none bg-transparent text-base leading-relaxed text-[#191919] focus:outline-none placeholder-[#666666]"
                  style={{ minHeight: '160px' }}
                />

                {mentionQuery.length > 0 && mentionResults.length > 0 && (
                  <div className="mb-2 overflow-hidden rounded-lg border border-[#dedede] bg-white shadow-sm">
                    {mentionResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => applyMention(user.name || 'user')}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#f3f2ef]"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#eef3f8] text-xs font-semibold text-[#0a66c2]">
                          {(user.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm text-[#191919]">{user.name || 'Unknown user'}</span>
                      </button>
                    ))}
                  </div>
                )}

                {mediaError && (
                  <p className="mb-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {mediaError}
                  </p>
                )}

                {uploadedMedia.length > 0 && (
                  <div className="mb-3 space-y-2">
                    {uploadedMedia.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-md border border-[#dedede] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#191919]">{item.filename}</p>
                          <p className="text-xs text-[#666666]">
                            {item.fileType} • {Math.max(1, Math.round(item.size / 1024))} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMedia(item.id)}
                          className="rounded-full p-1 text-[#666666] transition hover:bg-[#f3f2ef] hover:text-[#191919]"
                          aria-label="Remove attachment"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action chips */}
              <div className="px-4 py-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <EmojiPicker
                    onSelect={insertEmoji}
                    className="inline-flex items-center gap-1 text-sm text-[#666666] transition hover:text-[#191919]"
                  >
                    <Smile size={16} />
                    Add emoji
                  </EmojiPicker>

                  

                  <button
                    type="button"
                    onClick={getAiSuggestions}
                    disabled={!content.trim() || isLoadingAi}
                    className="inline-flex items-center gap-1 text-sm text-[#666666] transition hover:text-[#191919] disabled:opacity-50"
                  >
                    <Sparkles size={16} />
                    {isLoadingAi ? 'Thinking...' : 'AI assist'}
                  </button>

                  <span className="inline-flex items-center gap-1 text-xs text-[#666666]">
                    <AtSign size={12} />
                    Mention people with
                  </span>
                </div>

                {isScheduling && (
                  <div className="mt-3 flex items-center gap-2">
                    <label className="min-w-max text-sm font-medium text-[#191919]">Publish at</label>
                    <input
                      type="datetime-local"
                      value={scheduledFor}
                      onChange={(e) => setScheduledFor(e.target.value)}
                      className="rounded border border-[#dedede] px-3 py-1.5 text-sm focus:border-[#0a66c2] focus:outline-none"
                    />
                  </div>
                )}

                {aiSuggestions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {aiSuggestions.map((suggestion, index) => (
                      <button
                        key={`${suggestion}-${index}`}
                        type="button"
                        onClick={() => {
                          setContent(suggestion)
                          setAiSuggestions([])
                        }}
                        className="rounded-full border border-[#0a66c2] bg-[#eef3f8] px-2.5 py-1 text-xs font-medium text-[#0a66c2] transition hover:bg-[#dce9f5]"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* LinkedIn-style media toolbar */}
              <div className="px-4 py-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isUploadingMedia}
                    className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium text-[#666666] transition hover:bg-[#f3f2ef] hover:text-[#191919] disabled:opacity-50"
                    title="Add an image"
                  >
                    <ImageIcon size={18} />
                    Image
                  </button>

                  {!companyId && (
                    <>
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        disabled={isUploadingMedia}
                        className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium text-[#666666] transition hover:bg-[#f3f2ef] hover:text-[#191919] disabled:opacity-50"
                        title="Add a video"
                      >
                        <Video size={18} />
                        Video
                      </button>
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*"
                        className="hidden"
                        disabled={isUploadingMedia}
                        onChange={(event) => {
                          if (event.target.files) void uploadFiles(event.target.files, 'video')
                          event.target.value = ''
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => documentInputRef.current?.click()}
                        disabled={isUploadingMedia}
                        className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium text-[#666666] transition hover:bg-[#f3f2ef] hover:text-[#191919] disabled:opacity-50"
                        title="Add a document"
                      >
                        <FileText size={18} />
                        Document
                      </button>
                    </>
                  )}

                  {!companyId && <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      setIsPollModalOpen(true)
                    }}
                    title="Create a poll"
                    className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium text-[#666666] transition hover:bg-[#f3f2ef] hover:text-[#191919]"
                  >
                    <BarChart3 size={18} />
                    Poll
                  </button>}

                  
                </div>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple={!companyId}
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) {
                      void uploadFiles(e.target.files, 'image')
                    }
                    e.currentTarget.value = ''
                  }}
                />
                {!companyId && (
                  <input
                    ref={documentInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        void uploadFiles(e.target.files, 'document')
                      }
                      e.currentTarget.value = ''
                    }}
                  />
                )}
              </div>
            </form>
          </div>

          {/* Sticky footer */}
          <div className="flex items-center justify-between border-t border-[#dedede] px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#666666]">{content.length > 0 ? `${content.length} characters` : ''}</span>
              {content.length > 2800 && (
                <span className="text-xs font-medium text-[#b24020]">{3000 - content.length} left</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {!companyId && <button type="button" disabled={draftBusy || (!content.trim() && !uploadedMedia.length) || isSubmitting || isUploadingMedia} title="Save your unfinished post" onClick={() => void saveDraft()} className="text-sm font-semibold text-blue-700 disabled:opacity-50">Save draft</button>}
              {!companyId && <button
                type="button"
                onClick={() => setIsScheduling((prev) => !prev)}
                className="inline-flex items-center gap-2 text-sm text-[#666666] transition hover:text-[#191919]"
              >
                <Clock size={16} />
                {isScheduling ? 'Remove schedule' : ''}
              </button>}
              <button
                type="submit"
                form="create-post-form"
                disabled={!canSubmit || isSubmitting}
                className="rounded-full bg-[#0a66c2] px-5 py-1.5 text-sm font-semibold text-white transition hover:bg-[#004182] disabled:cursor-not-allowed disabled:bg-[#a8c4e2]"
              >
                {isSubmitting
                  ? isScheduling
                    ? 'Scheduling...'
                    : 'Posting...'
                  : isUploadingMedia
                    ? 'Uploading files...'
                    : isScheduling
                      ? 'Schedule'
                      : 'Post'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {confirmClose && <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"><div role="alertdialog" aria-modal="true" aria-label="Save unfinished post" className="bg-white rounded-lg p-6 max-w-sm w-full shadow-xl"><h3 className="font-semibold text-lg">Save your post as a draft?</h3><p className="text-sm text-gray-600 my-3">{companyId ? 'Discard this unfinished company post or keep editing.' : 'You can finish your post later from the post composer.'}</p>{draftError && <p role="alert" className="text-red-700 text-sm">{draftError}</p>}<div className="flex flex-wrap gap-2 mt-4"><button type="button" onClick={()=>setConfirmClose(false)} className="border rounded-full px-3 py-2">Keep editing</button><button type="button" onClick={()=>void discardCurrent()} disabled={draftBusy} className="border border-red-600 text-red-700 rounded-full px-3 py-2">Discard</button>{!companyId && <button type="button" disabled={draftBusy || (!content.trim() && !uploadedMedia.length)} onClick={()=>void saveDraft()} className="bg-[#0a66c2] text-white rounded-full px-3 py-2">{draftBusy ? 'Saving…' : 'Save as draft'}</button>}</div></div></div>}
      <CreatePollModal
        isOpen={isPollModalOpen}
        onClose={() => setIsPollModalOpen(false)}
        onPollCreated={(poll) => {
          setIsPollModalOpen(false)
          resetAndClose()
          onPostCreated?.({
            id: poll.postId,
            content: poll.question,
            createdAt: new Date().toISOString(),
            poll: { ...poll, userVoteOptionId: null },
          })
          router.refresh()
        }}
      />
    </div>
  )
}
