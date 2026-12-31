'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { ILocalTrack } from 'agora-rtc-sdk-ng'
import { uploadRecording } from '@/lib/stream-recorder'
import { BroadcastRequestError, isHostingBroadcast, lockBroadcastSound, signal } from './broadcast-client'
import { captureLiveMicrophone, listLiveMicrophones, resolveLiveMicrophoneId } from '@/lib/live-microphone'

type AgoraJoin = { appId: string; uid: number; token: string; publisherUid: number; isOwner: boolean; title: string; description: string; cover: boolean }
type PendingRecording = { blob: Blob; recordingId: string; duration: number }

export function Broadcast({ id, media, onEnd, ending }: { id: string; media?: MediaStream; onEnd?: () => void; ending?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const recordingTask = useRef<Promise<boolean> | null>(null)
  const [recording, setRecording] = useState(false)
  const [savingRecording, setSavingRecording] = useState(false)
  const [recordingSaved, setRecordingSaved] = useState(false)
  const [unsavedRecording, setUnsavedRecording] = useState<PendingRecording | null>(null)
  const [recordingError, setRecordingError] = useState('')
  const audio = useRef<HTMLAudioElement>(null)
  const releaseSound = useRef<(() => void) | null>(null)
  const [soundStarting, setSoundStarting] = useState(false)
  const replaceMicrophone = useRef<((track: MediaStreamTrack) => Promise<void>) | null>(null)
  const [status, setStatus] = useState('Connecting to broadcast?')
  const [copied, setCopied] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [hasAudioTrack, setHasAudioTrack] = useState(false)
  const [ownerPreview, setOwnerPreview] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [microphoneStatus, setMicrophoneStatus] = useState('')
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([])
  const [changingMic, setChangingMic] = useState(false)
  const [micOn, setMicOn] = useState(() => media?.getAudioTracks().some(track => track.enabled) ?? false)
  const [cameraOn, setCameraOn] = useState(() => media?.getVideoTracks().some(track => track.enabled) ?? false)
  const [viewerCount, setViewerCount] = useState(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [hasCover, setHasCover] = useState(false)

  useEffect(() => {
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    let leave: (() => void) | undefined
    let viewerUid: number | undefined
    const localTracks: ILocalTrack[] = []
    const player = video.current
    const audioPlayer = audio.current
    if (media && player) player.srcObject = new MediaStream(media.getVideoTracks())
    if (media) {
      void navigator.mediaDevices.enumerateDevices().then(devices => {
        if (!disposed) {
          setMicrophones(devices.filter(device => device.kind === 'audioinput'))
        }
      }).catch(() => {})
    }

    const close = () => {
      if (recorder.current?.state === 'recording') recorder.current.stop()
      clearTimeout(timer)
      leave?.()
      leave = undefined
      for (const track of localTracks) track.close()
      replaceMicrophone.current = null
      if (player) player.srcObject = null
      if (audioPlayer) {
        audioPlayer.pause()
        audioPlayer.srcObject = null
      }
      releaseSound.current?.()
      releaseSound.current = null
      if (viewerUid !== undefined) {
        void signal('agora-leave', { id, uid: viewerUid }).catch(() => {})
        viewerUid = undefined
      }
    }

    const fail = (error: unknown) => {
      if (disposed) return
      close()
      if (media) {
        media.getTracks().forEach(track => track.stop())
        void signal('end', { id }).catch(() => {})
      }
      setStatus(error instanceof Error ? error.message : 'Broadcast connection failed.')
    }

    async function run() {
      const [sdk, credentials] = await Promise.all([
        import('agora-rtc-sdk-ng'),
        signal<AgoraJoin>('agora-join', { id, host: !!media }),
      ])
      if (disposed) return
      const AgoraRTC = sdk.default
      const client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' })
      const incomingVideo = new MediaStream()
      const incomingAudio = new MediaStream()
      const isOwnerPreview = !media && credentials.isOwner
      setOwnerPreview(isOwnerPreview)
      if (!media && player) player.srcObject = incomingVideo

      client.on('user-published', (user, kind) => {
        if (media || user.uid !== credentials.publisherUid || (kind !== 'audio' && kind !== 'video')) return
        if (kind === 'audio' && isOwnerPreview) return
        void client.subscribe(user, kind).then(() => {
          if (disposed) return
          const remote = kind === 'audio' ? user.audioTrack : user.videoTrack
          if (!remote) return
          const incoming = kind === 'audio' ? incomingAudio : incomingVideo
          for (const previous of incoming.getTracks()) incoming.removeTrack(previous)
          incoming.addTrack(remote.getMediaStreamTrack())
          if (kind === 'audio') {
            if (audioPlayer && audioPlayer.srcObject !== incomingAudio) audioPlayer.srcObject = incomingAudio
            setHasAudioTrack(true)
          }
          setStatus('Live')
        }).catch(() => {
          if (!disposed) setStatus('Could not receive the live stream. Reload to try again.')
        })
      })
      client.on('user-left', () => {
        if (!media && !disposed) setStatus('Waiting for the host?')
      })
      client.on('token-privilege-will-expire', () => {
        void signal<AgoraJoin>('agora-join', { id, host: !!media, uid: credentials.uid })
          .then(result => { if (!disposed) return client.renewToken(result.token) })
          .catch(fail)
      })

      await client.setClientRole(media ? 'host' : 'audience')
      if (disposed) return
      await client.join(credentials.appId, id, credentials.token, credentials.uid)
      if (disposed) {
        await client.leave()
        return
      }
      if (!media) viewerUid = credentials.uid
      leave = () => { void client.leave().catch(() => {}) }
      setTitle(credentials.title)
      setDescription(credentials.description)
      setHasCover(credentials.cover)

      if (media) {
        const mic = media.getAudioTracks()[0]
        const camera = media.getVideoTracks()[0]
        if (!mic || !camera) throw new Error('Camera and microphone are required.')
        let audioTrack = AgoraRTC.createCustomAudioTrack({ mediaStreamTrack: mic, encoderConfig: 'speech_standard' })
        const videoTrack = AgoraRTC.createCustomVideoTrack({ mediaStreamTrack: camera })
        localTracks.push(audioTrack, videoTrack)
        await client.publish(localTracks)
        if (disposed) return
        replaceMicrophone.current = async track => {
          const replacement = AgoraRTC.createCustomAudioTrack({ mediaStreamTrack: track, encoderConfig: 'speech_standard' })
          try {
            await client.unpublish(audioTrack)
            await client.publish(replacement)
            if (disposed) throw new Error('Broadcast ended')
          } catch (error) {
            replacement.close()
            if (!disposed) await client.publish(audioTrack).catch(() => {})
            throw error
          }
          localTracks[0] = replacement
          audioTrack.close()
          audioTrack = replacement
        }
        if (!disposed) setStatus('Live')
      }

      const heartbeat = async () => {
        try {
          if (media) {
            const result = await signal<{ peers: unknown[] }>('host', { id })
            if (!disposed) setViewerCount(result.peers.length)
          } else {
            await signal('agora-audience', { id, uid: credentials.uid })
          }
        } catch (error) {
          if (error instanceof TypeError || (error instanceof BroadcastRequestError && error.status >= 500)) {
            if (!disposed) timer = setTimeout(heartbeat, 5000)
            return
          }
          fail(error)
          return
        }
        if (!disposed) timer = setTimeout(heartbeat, 5000)
      }
      if (!disposed) void heartbeat()
    }
    void run().catch(fail)
    return () => {
      disposed = true
      close()
    }
  }, [id, media])

  function stopViewerSound() {
    audio.current?.pause()
    releaseSound.current?.()
    releaseSound.current = null
    setSoundEnabled(false)
  }

  useEffect(() => {
    if (!soundEnabled || media || !navigator.locks) return
    let active = true
    const timer = setInterval(() => {
      void isHostingBroadcast(id).then(hosting => {
        if (!active || !hosting) return
        stopViewerSound()
        setAudioError('Sound paused because this browser is hosting the stream.')
      }).catch(() => {})
    }, 1000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [id, media, soundEnabled])

  async function toggleViewerSound() {
    const player = audio.current
    if (!player || soundStarting) return
    if (soundEnabled) {
      stopViewerSound()
      return
    }

    setSoundStarting(true)
    setAudioError('')
    let release: (() => void) | null = null
    try {
      if (navigator.locks) {
        if (await isHostingBroadcast(id)) {
          setAudioError('Use a different device to listen while this browser hosts the stream.')
          return
        }
        release = await lockBroadcastSound(id)
        if (!release) {
          setAudioError('Sound is already playing in another tab for this stream.')
          return
        }
      }
      if (audio.current !== player || !player.srcObject) return
      releaseSound.current = release
      release = null
      await player.play()
    } catch {
      stopViewerSound()
      setAudioError('Audio could not start. Try turning on sound again.')
    } finally {
      release?.()
      setSoundStarting(false)
    }
  }

  const path = '/streams/watch/' + encodeURIComponent(id)

  async function saveRecording({ blob, recordingId, duration }: PendingRecording) {
    setSavingRecording(true)
    const result = await uploadRecording(blob, { streamId: id, streamType: 'broadcast', recordingId, duration })
    setSavingRecording(false)
    setRecordingSaved(result.success)
    setUnsavedRecording(result.success ? null : { blob, recordingId, duration })
    if (!result.success) setRecordingError(result.error || 'Could not save the recording.')
    return result.success
  }

  async function endStream() {
    const task = recordingTask.current
    if (recorder.current?.state === 'recording') {
      setSavingRecording(true)
      recorder.current.stop()
    }
    if (task && !await task) return
    onEnd?.()
  }

  function toggleRecording() {
    if (recorder.current) {
      if (recorder.current.state === 'recording') {
        setSavingRecording(true)
        recorder.current.stop()
      }
      return
    }
    setRecordingError('')
    setRecordingSaved(false)
    setUnsavedRecording(null)
    try {
      if (typeof MediaRecorder === 'undefined') throw new Error('This browser does not support live recording.')
      const videoSource = media ?? video.current?.srcObject
      const audioSource = media ?? audio.current?.srcObject
      const videoTracks = videoSource instanceof MediaStream ? videoSource.getVideoTracks() : []
      const audioTracks = audioSource instanceof MediaStream ? audioSource.getAudioTracks() : []
      if (!videoTracks.some(track => track.readyState === 'live') || !audioTracks.some(track => track.readyState === 'live')) {
        throw new Error('Wait for both video and audio before starting a recording.')
      }

      const capture = new MediaRecorder(new MediaStream([...videoTracks, ...audioTracks]))
      const recordingId = crypto.randomUUID()
      const startedAt = performance.now()
      const chunks: Blob[] = []
      capture.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
      capture.onerror = () => setRecordingError('Recording was interrupted.')
      capture.start(1000)
      recorder.current = capture
      recordingTask.current = new Promise(resolve => {
        capture.onstop = async () => {
          recorder.current = null
          setRecording(false)
          if (!chunks.length) {
            setSavingRecording(false)
            setRecordingError('No video or audio was captured.')
            recordingTask.current = null
            resolve(false)
            return
          }

          const mime = capture.mimeType || chunks[0].type || 'video/webm'
          const blob = new Blob(chunks, { type: mime })
          const duration = Math.floor((performance.now() - startedAt) / 1000)
          const saving = saveRecording({ blob, recordingId, duration })
          try {
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'live-recording-' + id + '.' + (mime.startsWith('video/mp4') ? 'mp4' : 'webm')
            document.body.appendChild(link)
            link.click()
            link.remove()
            setTimeout(() => URL.revokeObjectURL(url), 30_000)
          } catch (error) {
            console.error('Could not download the recording:', error)
          }
          const saved = await saving
          recordingTask.current = null
          resolve(saved)
        }
      })
      setRecording(true)
    } catch (error) {
      setRecordingError(error instanceof Error ? error.message : 'Unable to record this stream.')
    }
  }

  const microphoneOptions = listLiveMicrophones(microphones)
  const activeMicrophoneId = resolveLiveMicrophoneId(microphones, media?.getAudioTracks()[0]?.getSettings().deviceId ?? '')

  return (
    <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      {title && <h1 className="text-xl font-bold">{title}</h1>}
      <p role="status" className="text-sm font-semibold">{status}</p>
      {description && <p className="whitespace-pre-wrap text-sm text-gray-700">{description}</p>}
      <video
        poster={hasCover ? "/api/streams/broadcast?cover=" + encodeURIComponent(id) : undefined}
        ref={video}
        autoPlay
        muted
        playsInline
        controls={!media}
        className="aspect-video w-full rounded-lg bg-black"
      />
      {!media && (
        <audio
          ref={audio}
          onPlaying={() => setSoundEnabled(true)}
          onPause={() => {
            releaseSound.current?.()
            releaseSound.current = null
            setSoundEnabled(false)
          }}
        />
      )}
      {ownerPreview && <p role="status" className="text-sm text-gray-600">Host preview is silent to prevent feedback.</p>}
      {!media && !ownerPreview && !hasAudioTrack && status === 'Live' && <p role="status" className="text-sm text-gray-600">No microphone track received from the host.</p>}
      {!media && !ownerPreview && hasAudioTrack && (
        <button type="button" disabled={soundStarting} onClick={toggleViewerSound} className="rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {soundEnabled ? 'Mute sound' : 'Turn on sound'}
        </button>
      )}
      {!media && audioError && <p role="alert" className="text-sm text-red-700">{audioError}</p>}
      {media && microphoneStatus && <p role="status" className="text-sm text-gray-700">{microphoneStatus}</p>}
      {(media || status === 'Live' || recording || savingRecording) && (
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap py-1 [&>*]:shrink-0">
          <button type="button" onClick={toggleRecording} aria-pressed={recording} disabled={savingRecording || ending}
            className="rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2]">
            {savingRecording ? 'Saving recording…' : recording ? 'Stop and save recording' : 'Record video and audio'}
          </button>
          {media && <>
            {microphoneOptions.length === 1 && microphoneOptions[0].label && (
              <span className="max-w-56 truncate rounded-full bg-gray-100 px-3 py-2 text-xs text-gray-700">
                {microphoneOptions[0].label}
              </span>
            )}
            {microphoneOptions.length > 1 && (
              <select aria-label="Microphone input" disabled={changingMic || ending}
                value={activeMicrophoneId}
                onChange={async event => {
                  const deviceId = event.target.value
                  if (deviceId === activeMicrophoneId) return
                  const previous = media.getAudioTracks()[0]
                  const wasEnabled = previous?.enabled ?? true
                  setChangingMic(true)
                  if (previous) previous.enabled = false
                  let next: MediaStreamTrack | undefined
                  try {
                    const input = await captureLiveMicrophone(false, deviceId)
                    next = input.getAudioTracks()[0]
                    if (!next || !replaceMicrophone.current) throw new Error('Microphone unavailable')
                    next.enabled = wasEnabled
                    await replaceMicrophone.current(next)
                    media.addTrack(next)
                    if (previous) media.removeTrack(previous)
                    previous?.stop()
                    setMicrophoneStatus('Microphone switched.')
                  } catch (error) {
                    next?.stop()
                    if (previous?.readyState === 'live') previous.enabled = wasEnabled
                    setMicrophoneStatus(error instanceof Error && !(error instanceof DOMException)
                      ? error.message
                      : 'Could not switch microphone. Check its connection and permissions.')
                  } finally {
                    setChangingMic(false)
                  }
                }} className="max-w-56 truncate rounded-full border px-4 py-2 text-sm">
                <option value="" disabled>Select microphone</option>
                {microphoneOptions.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || 'Microphone ' + (index + 1)}</option>)}
              </select>
            )}
            <button type="button" disabled={changingMic} aria-pressed={!micOn} onClick={() => {
              for (const track of media.getAudioTracks()) track.enabled = !micOn
              setMicOn(!micOn)
            }} className="rounded-full border px-4 py-2 text-sm">{micOn ? 'Mute mic' : 'Unmute mic'}</button>
            <button type="button" aria-pressed={!cameraOn} onClick={() => {
              for (const track of media.getVideoTracks()) track.enabled = !cameraOn
              setCameraOn(!cameraOn)
            }} className="rounded-full border px-4 py-2 text-sm">{cameraOn ? 'Turn off camera' : 'Turn on camera'}</button>
            <span aria-live="polite" className="rounded-full bg-blue-50 px-3 py-2 text-sm font-semibold text-[#0a66c2]">
              {viewerCount} {viewerCount === 1 ? 'viewer' : 'viewers'}
            </span>
            <button type="button" onClick={() => {
              void navigator.clipboard.writeText(new URL(path, location.origin).href).then(() => setCopied(true)).catch(() => setCopied(false))
            }} className="rounded-full border px-4 py-2 text-sm">{copied ? 'Copied' : 'Copy link'}</button>
            <button type="button" onClick={endStream} disabled={savingRecording || ending} className="rounded-full bg-red-700 px-4 py-2 text-sm text-white disabled:opacity-50">{ending ? 'Ending…' : 'End stream'}</button>
          </>}
        </div>
      )}
      {recordingSaved && <p role="status" className="text-sm text-gray-700">
        Saved to <Link href="/recordings" className="font-semibold text-[#0a66c2] hover:underline">Stream Recordings</Link>.
      </p>}
      {recordingError && <p role="alert" className="text-sm text-red-700">{recordingError}</p>}
      {unsavedRecording && <button type="button" disabled={savingRecording || ending} onClick={() => {
        setRecordingError('')
        void saveRecording(unsavedRecording)
      }} className="rounded-full border px-4 py-2 text-sm">Retry saving recording</button>}
    </section>
  )
}
