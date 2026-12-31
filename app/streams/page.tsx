'use client'
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link'
import { Modal } from '@/components/ui/Modal'
import { useSession } from 'next-auth/react'
import { Broadcast } from './Broadcast'
import { MicrophoneCheck } from './MicrophoneCheck'
import { BroadcastRequestError, lockBroadcast, signal } from './broadcast-client'
import { captureLiveMicrophone } from '@/lib/live-microphone'
import { useEffect, useEffectEvent, useState } from 'react'
import { Flame, Radio, Video, Clock, Eye, AlertCircle, Film, Plus, ImagePlus } from 'lucide-react'

type Stream = {
  id: string
  title: string
  status: string
  broadcasterName: string
  viewerCount?: number
  startedAt?: string
}

type StreamsResponse = {
  streams: Stream[]
}

function formatDate(value?: string) {
  if (!value) return 'Unknown start time'
  return new Date(value).toLocaleString()
}

function broadcastErrorMessage(error: unknown, device: 'Camera' | 'Microphone' | null) {
  if (!(error instanceof DOMException)) {
    return error instanceof Error ? error.message : 'Unable to start the broadcast.'
  }

  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return (device ?? 'Media') + ' access is blocked. Allow it in Chrome site controls and Windows Privacy & security and retry.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return (device ?? 'Media device') + ' was not found. Connect or enable it and try again.'
    case 'NotReadableError':
    case 'AbortError':
      return (device ?? 'Media device') + ' could not start. Close any Teams or other call using it, then try again.'
    default:
      return 'Unable to access your camera and microphone (' + error.name + ').'
  }
}

export default function StreamsHubPage() {
  const { data: session } = useSession()
  const [liveStreams, setLiveStreams] = useState<Stream[]>([])
  const [myStreams, setMyStreams] = useState<Stream[]>([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showLiveDetails, setShowLiveDetails] = useState(false)
  const [scheduleLater, setScheduleLater] = useState(false)
  const [microphoneId, setMicrophoneId] = useState('')
  const [checkingMicrophone, setCheckingMicrophone] = useState(false)
  const [scheduleStart, setScheduleStart] = useState('')
  const [scheduleEnd, setScheduleEnd] = useState('')
  const [historyVersion, setHistoryVersion] = useState(0)

  async function scheduleBroadcast() {
    if (starting || !liveTitle.trim()) return
    const start = new Date(scheduleStart)
    const end = new Date(scheduleEnd)
    setBroadcastError('')
    if (!(start.getTime() > Date.now() && end.getTime() > start.getTime())) {
      setBroadcastError('Choose a future start time and an end time after it.')
      return
    }
    setStarting(true)
    try {
      await signal('schedule', {
        title: liveTitle, description: liveDescription, visibility, coverImage: coverPreview,
        startDate: start.toISOString(), endDate: end.toISOString(),
      })
      setShowLiveDetails(false)
      setScheduleStart('')
      setScheduleEnd('')
      setHistoryVersion(version => version + 1)
    } catch (error) {
      setBroadcastError(broadcastErrorMessage(error, null))
    } finally {
      setStarting(false)
    }
  }
  const [liveTitle, setLiveTitle] = useState('')
  const [liveDescription, setLiveDescription] = useState('')
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [broadcast, setBroadcast] = useState<{ id: string; media: MediaStream; release?: () => void } | null>(null)
  const [starting, setStarting] = useState(false)
  const [ending, setEnding] = useState(false)
  const [resumeId, setResumeId] = useState<string | null>(null)
  const [endError, setEndError] = useState('')
  const [broadcastError, setBroadcastError] = useState('')
  const [needsPolicyReload, setNeedsPolicyReload] = useState(false)
  const [visibility, setVisibility] = useState('public')
  const [publicBroadcasts, setPublicBroadcasts] = useState<{ id: string; title: string; hasCover: boolean }[]>([])
  const restoreBroadcast = useEffectEvent((id: string, signal: AbortSignal) => {
    if (navigator.locks) void resumeBroadcast(id, signal)
  })

  useEffect(() => {
    const controller = new AbortController()
    const refresh = () => {
      void signal<{ broadcasts: { id: string; title: string; hasCover: boolean }[] }>('list', {})
        .then(result => setPublicBroadcasts(result.broadcasts)).catch(() => {})
    }
    refresh()
    const previous = sessionStorage.getItem('mx-host-broadcast')
    if (previous) {
      void signal('host', { id: previous }).then(() => {
        if (controller.signal.aborted) return
        setResumeId(previous)
        restoreBroadcast(previous, controller.signal)
      }).catch(error => {
        if (controller.signal.aborted) return
        if (error instanceof BroadcastRequestError && [403, 404].includes(error.status)) {
          sessionStorage.removeItem('mx-host-broadcast')
        } else {
          setResumeId(previous)
        }
      })
    }
    const timer = setInterval(refresh, 5000)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    if (!broadcast) return
    return () => {
      broadcast.media.getTracks().forEach(track => track.stop())
      broadcast.release?.()
    }
  }, [broadcast])

  async function endBroadcast() {
    const id = broadcast?.id ?? resumeId
    if (!id || ending) return
    setEnding(true)
    setEndError('')
    try {
      await signal('end', { id })
    } catch (error) {
      if (!(error instanceof BroadcastRequestError && error.status === 404)) {
        setEndError('Could not end the stream. Try End stream again.')
        return
      }
    } finally {
      setEnding(false)
    }
    sessionStorage.removeItem('mx-host-broadcast')
    setResumeId(null)
    setBroadcast(null)
  }

  async function resumeBroadcast(id = resumeId, abort?: AbortSignal) {
    if (!id || starting || ending || broadcast) return
    setStarting(true)
    setEndError('')
    let media: MediaStream | undefined
    let release: (() => void) | undefined
    try {
      if (navigator.locks) {
        release = await lockBroadcast(id) ?? undefined
        if (!release) throw new Error('This broadcast is running in another tab. Return to the original host tab.')
      }
      if (abort?.aborted) return
      media = await captureLiveMicrophone(true, microphoneId || undefined)
      if (abort?.aborted) return
      await signal('resume', { id })
      if (abort?.aborted) return
      setBroadcast({ id, media, release })
      media = undefined
      release = undefined
    } catch (error) {
      if (abort?.aborted) return
      if (error instanceof BroadcastRequestError && error.status === 404) {
        sessionStorage.removeItem('mx-host-broadcast')
        setResumeId(null)
      }
      setEndError(broadcastErrorMessage(error, null))
    } finally {
      media?.getTracks().forEach(track => track.stop())
      release?.()
      if (!abort?.aborted) setStarting(false)
    }
  }

  async function startBroadcast(scheduledId?: string) {
    if (starting || checkingMicrophone || broadcast || resumeId || (!scheduledId && !liveTitle.trim())) return
    const policy = (document as Document & {
      featurePolicy?: { allowsFeature(feature: string): boolean }
    }).featurePolicy
    if (policy && (!policy.allowsFeature('camera') || !policy.allowsFeature('microphone'))) {
      setNeedsPolicyReload(true)
      setBroadcastError('This page was loaded with camera or microphone disabled by the site. Reload the Live Streams page to apply the updated permissions policy.')
      return
    }
    setNeedsPolicyReload(false)
    setStarting(true)
    setBroadcastError('')
    let media: MediaStream | undefined
    let device: 'Camera' | 'Microphone' | null = null
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost.')
      media = new MediaStream()
      device = 'Camera'
      const camera = await navigator.mediaDevices.getUserMedia({ video: true })
      camera.getTracks().forEach(track => media?.addTrack(track))
      device = 'Microphone'
      const microphone = await captureLiveMicrophone(false, microphoneId || undefined)
      microphone.getTracks().forEach(track => media?.addTrack(track))
      device = null
      const { id } = await (scheduledId
        ? signal<{ id: string }>('start-scheduled', { id: scheduledId })
        : signal<{ id: string }>('start', { title: liveTitle, visibility, description: liveDescription, coverImage: coverPreview }))
      const release = await lockBroadcast(id)
      sessionStorage.setItem('mx-host-broadcast', id)
      setBroadcast({ id, media, release: release ?? undefined })
      setShowLiveDetails(false)
    } catch (error) {
      media?.getTracks().forEach(track => track.stop())
      setBroadcastError(broadcastErrorMessage(error, device))
    } finally {
      setStarting(false)
    }
  }

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const broadcastId = broadcast?.id

  useEffect(() => {
    const controller = new AbortController()
    const run = async () => {
      setLoading(true)
      setError(null)

      try {
        const [liveRes, mineRes] = await Promise.all([
          fetch('/api/streams/live?page=1&pageSize=20', { cache: 'no-store', signal: controller.signal }),
          fetch('/api/streams/my-streams?page=1&pageSize=20', { cache: 'no-store', signal: controller.signal }),
        ])

        if (!mineRes.ok) throw new Error('Failed to load your stream history')

        const minePayload = (await mineRes.json()) as StreamsResponse
        if (!controller.signal.aborted) setMyStreams(minePayload.streams || [])
        if (liveRes.ok) {
          const livePayload = (await liveRes.json()) as StreamsResponse
          if (!controller.signal.aborted) setLiveStreams(livePayload.streams || [])
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load streams'
        if (!controller.signal.aborted) setError(message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void run()
    return () => controller.abort()
  }, [broadcastId, historyVersion])

  return (
    <div className="w-full space-y-6">
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create live stream" size="md">
        <p className="mb-5 text-sm text-gray-500">Choose when you would like to go live.</p>
        <div className="space-y-3">
          <button type="button" onClick={() => { setScheduleLater(false); setShowCreateModal(false); setShowLiveDetails(true) }} className="flex w-full items-start gap-3 rounded-xl border border-gray-200 p-4 text-left transition hover:border-[#0a66c2] hover:bg-blue-50">
            <span className="rounded-full bg-blue-50 p-2 text-[#0a66c2]"><Radio className="h-5 w-5" /></span>
            <div><p className="text-sm font-semibold text-gray-900">Create live stream now</p><p className="mt-1 text-xs text-gray-500">Enter your live stream details.</p></div>
          </button>
          <button type="button" onClick={() => { setScheduleLater(true); setShowCreateModal(false); setShowLiveDetails(true) }} className="flex w-full items-start gap-3 rounded-xl border border-gray-200 p-4 text-left transition hover:border-[#0a66c2] hover:bg-blue-50">
            <span className="rounded-full bg-blue-50 p-2 text-[#0a66c2]"><Clock className="h-5 w-5" /></span>
            <div><p className="text-sm font-semibold text-gray-900">Schedule for later</p><p className="mt-1 text-xs text-gray-500">Choose your stream details, date and time.</p></div>
          </button>
        </div>
      </Modal>
      <Modal isOpen={showLiveDetails} onClose={() => { if (!starting) setShowLiveDetails(false) }} title={scheduleLater ? "Schedule live stream" : "Live stream details"} size="md">
        <div className="space-y-5">
          <p className="text-sm text-gray-500">Tell your audience what your live stream is about.</p>
          <label className="relative flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#9bc4e9] bg-gradient-to-br from-blue-50 to-white p-5 text-center transition hover:border-[#0a66c2] hover:from-blue-100 focus-within:ring-2 focus-within:ring-blue-200">
            {coverPreview ? <img src={coverPreview} alt="Selected cover preview" className="absolute inset-0 h-full w-full object-cover" /> : <><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0a66c2] shadow-sm"><ImagePlus className="h-6 w-6" /></span><span className="mt-3 text-sm font-semibold text-[#0a66c2]">Upload cover image</span><span className="mt-1 text-xs text-gray-500">Choose an image ? 16:9 recommended</span></>}
            {coverPreview && <span className="relative rounded-full bg-black/60 px-3 py-1 text-xs text-white">Change image</span>}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 2 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { setBroadcastError('Choose a PNG, JPEG or WebP image up to 2 MB.'); return }; setBroadcastError(''); const reader = new FileReader(); reader.onload = () => setCoverPreview(typeof reader.result === 'string' ? reader.result : null); reader.readAsDataURL(file) }} />
          </label>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
            <div>
              <label htmlFor="organizer-name" className="mb-1.5 block text-sm font-semibold text-gray-700">Organizer name</label>
              <input id="organizer-name" value={session?.user?.name || ''} readOnly placeholder="Your name" className="h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 shadow-sm text-sm text-gray-700 outline-none" />
            </div>
            <div>
              <label htmlFor="organizer-email" className="mb-1.5 block text-sm font-semibold text-gray-700">Organizer email</label>
              <input id="organizer-email" type="email" value={session?.user?.email || ''} readOnly placeholder="Your email" className="h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 shadow-sm text-sm text-gray-700 outline-none" />
            </div>
          </div>
          <div>
            <label htmlFor="live-title" className="mb-1.5 block text-sm font-semibold text-gray-700">Title <span className="text-red-600">*</span></label>
            <input id="live-title" value={liveTitle} onChange={(event) => setLiveTitle(event.target.value)} maxLength={100} placeholder="Give your live stream a title" className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 shadow-sm transition hover:border-slate-400 text-sm outline-none focus:border-[#0a66c2] focus:ring-2 focus:ring-blue-100" />
          </div>
          <div>
            <label htmlFor="live-description" className="mb-1.5 block text-sm font-semibold text-gray-700">Description</label>
            <textarea id="live-description" value={liveDescription} onChange={(event) => setLiveDescription(event.target.value)} rows={3} maxLength={2000} placeholder="What will you talk about?" className="min-h-24 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 shadow-sm transition hover:border-slate-400 py-2.5 text-sm outline-none focus:border-[#0a66c2] focus:ring-2 focus:ring-blue-100" />
          </div>
          {scheduleLater && <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
            <div><label htmlFor="live-start" className="mb-1.5 block text-sm font-semibold text-gray-700">Start date and time</label><input id="live-start" type="datetime-local" value={scheduleStart} onChange={event => setScheduleStart(event.target.value)} className="h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 shadow-sm transition hover:border-slate-400 text-sm text-gray-700 focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-blue-100" /></div>
            <div><label htmlFor="live-end" className="mb-1.5 block text-sm font-semibold text-gray-700">End date and time</label><input id="live-end" type="datetime-local" value={scheduleEnd} onChange={event => setScheduleEnd(event.target.value)} className="h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 shadow-sm transition hover:border-slate-400 text-sm text-gray-700 focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-blue-100" /></div>
          </div>}
          <div>
            <label htmlFor="live-visibility" className="mb-1.5 block text-sm font-semibold text-gray-700">Visibility</label>
            <select id="live-visibility" value={visibility} onChange={event => setVisibility(event.target.value)} className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 shadow-sm transition hover:border-slate-400 text-sm text-gray-700 focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-blue-100"><option value="public">Public</option><option value="unlisted">Unlisted</option></select>
            <p className="mt-1 text-xs text-gray-500">Public can be discovered by everyone; unlisted is intended for people with a link.</p>
          </div>
          <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{scheduleLater ? 'Scheduling saves the date and time. Camera and microphone require you to start the broadcast manually.' : 'Cover images must be PNG, JPEG or WebP and no larger than 2 MB.'}</div>
          {broadcastError && <p role="alert" className="text-sm text-red-700">{broadcastError}</p>}
          {!scheduleLater && (
            <MicrophoneCheck
              disabled={starting}
              deviceId={microphoneId}
              onDeviceChange={setMicrophoneId}
              onActiveChange={setCheckingMicrophone}
            />
          )}
          {needsPolicyReload && !scheduleLater && (
            <button type="button" onClick={() => window.location.reload()} className="text-sm font-semibold text-[#0a66c2] underline">Reload Live Streams</button>
          )}
          <div className="flex justify-between gap-3 border-t border-gray-100 pt-4">
            <button type="button" disabled={starting} onClick={() => { setShowLiveDetails(false); setShowCreateModal(true) }} className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">Back</button>
            <button type="button" onClick={scheduleLater ? scheduleBroadcast : () => void startBroadcast()} disabled={starting || !liveTitle.trim() || (scheduleLater ? !scheduleStart || !scheduleEnd : !!broadcast || checkingMicrophone)} className="rounded-full bg-[#0a66c2] px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{scheduleLater ? "Schedule" : starting ? "Connecting?" : "Go live"}</button>
          </div>
        </div>
      </Modal>
      {broadcast && <Broadcast id={broadcast.id} media={broadcast.media} onEnd={endBroadcast} ending={ending} />}
      {!broadcast && resumeId && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4">
          <button type="button" disabled={starting || ending} onClick={() => void resumeBroadcast()} className="rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{starting ? 'Reconnecting…' : 'Resume broadcast'}</button>
          <button type="button" disabled={starting || ending} onClick={endBroadcast} className="rounded-full border px-4 py-2 text-sm disabled:opacity-50">End stream</button>
        </div>
      )}
      {endError && <p role="alert" className="text-sm text-red-700">{endError}</p>}
      {/* Header Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Live Streams</h1>
              <p className="mt-0.5 text-sm text-gray-500">Discover live sessions and track your own streams.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={!!broadcast || !!resumeId || starting} onClick={() => setShowCreateModal(true)} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:opacity-50">
            <Plus className="h-4 w-4" /> Create live stream
          </button>
          <Link
            href="/recordings"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-xs hover:bg-gray-50 transition-colors self-start sm:self-auto"
          >
            <Film className="h-4 w-4 text-gray-500" />
            View Recordings
          </Link>
          </div>
        </div>
      </div>

          {publicBroadcasts.length > 0 && (
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="font-semibold text-gray-900">Watch live</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publicBroadcasts.map(stream => (
              <li key={stream.id}>
                <Link href={'/streams/watch/' + stream.id} target={broadcast ? '_blank' : undefined} rel={broadcast ? 'noopener noreferrer' : undefined} className="group block overflow-hidden rounded-xl border border-gray-200 transition hover:border-[#0a66c2] hover:shadow-md">
                  <div className="relative grid aspect-video place-items-center overflow-hidden bg-blue-50 text-[#0a66c2]">
                    {stream.hasCover ? (
                      <img src={'/api/streams/broadcast?cover=' + encodeURIComponent(stream.id)} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    ) : <Radio className="h-9 w-9" aria-hidden="true" />}
                    <span className="absolute left-3 top-3 rounded-md bg-red-700 px-2 py-1 text-xs font-semibold text-white">Live</span>
                  </div>
                  <div className="p-3">
                    <h3 className="break-words text-sm font-semibold text-gray-900 group-hover:text-[#0a66c2]">{stream.title}</h3>
                    <span className="mt-1 block text-xs font-medium text-[#0a66c2]">Watch stream</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Loading State */}
          {loading ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-xs">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-red-600 border-r-transparent align-[-0.125em]" />
              <p className="mt-3 text-sm text-gray-500">Loading streams...</p>
            </div>
          ) : null}

          {/* Error State */}
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          ) : null}

          {/* Live Now Section */}
          {false && !loading && (
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
              <div className="border-b border-gray-100 bg-gray-50/70 px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-red-600 animate-pulse" />
                  <h2 className="text-base font-semibold text-gray-900">Live Now</h2>
                </div>
                {liveStreams.length > 0 && (
                  <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                    {liveStreams.length} active
                  </span>
                )}
              </div>

              {liveStreams.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 mb-3">
                    <Video className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-gray-700">No public streams are currently live.</p>
                  <p className="mt-1 text-xs text-gray-500">Check back later or start your own stream.</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {liveStreams.map((stream) => (
                    <li key={stream.id} className="p-4 sm:p-5 transition-colors hover:bg-gray-50/60">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <Radio className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{stream.title}</p>
                            <p className="mt-0.5 text-xs text-gray-500">By {stream.broadcasterName}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                              <span className="flex items-center gap-1 font-medium text-gray-700">
                                <Eye className="h-3.5 w-3.5 text-gray-400" />
                                Viewers: {stream.viewerCount ?? 0}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-gray-400" />
                                Started: {formatDate(stream.startedAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="self-start sm:self-center">
                          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-red-50 text-red-700 border border-red-200">
                            Status: {stream.status}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* My Streams Section */}
          {!loading && (
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
              <div className="border-b border-gray-100 bg-gray-50/70 px-5 py-3.5 flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-900">My Streams</h2>
                {myStreams.length > 0 && (
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    {myStreams.length} total
                  </span>
                )}
              </div>

              {broadcastError && !showLiveDetails && <p role="alert" className="px-5 pt-3 text-sm text-red-700">{broadcastError}</p>}
              {error ? (
                <p className="p-8 text-center text-sm text-gray-600">Stream history is temporarily unavailable.</p>
              ) : myStreams.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 mb-3">
                    <Flame className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-gray-700">You have not started any streams yet.</p>
                  <p className="mt-1 text-xs text-gray-500">Your broadcast history will appear here once you go live.</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {myStreams.map((stream) => (
                    <li key={stream.id} className="p-4 sm:p-5 transition-colors hover:bg-gray-50/60">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                            <Video className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{stream.title}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-gray-400" />
                                {stream.status === 'scheduled' ? 'Scheduled for' : 'Started'}: {formatDate(stream.startedAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="self-start sm:self-center">
                          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-gray-100 text-gray-700 border border-gray-200">
                            Status: {stream.status}
                          </span>
                          {stream.status === 'scheduled' && (
                            <button type="button" disabled={starting || !!broadcast || !!resumeId}
                              onClick={() => void startBroadcast(stream.id)}
                              className="ml-2 rounded-full bg-[#0a66c2] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
                              Go live
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
    </div>
  )
}
