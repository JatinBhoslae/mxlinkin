'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { io, Socket } from 'socket.io-client'
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Minimize2,
} from 'lucide-react'
import { getClientSocketBaseUrl } from '@/lib/socket-config'

export type CallType = 'audio' | 'video'
export type CallStatus = 'connecting' | 'ringing' | 'connected' | 'ended' | 'declined' | 'failed'

interface CallModalProps {
  recipientId: string
  recipientName: string
  callType: CallType
  onClose: () => void
}

const STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

export function CallModal({ recipientId, recipientName, callType, onClose }: CallModalProps) {
  const { data: session } = useSession()
  const [status, setStatus] = useState<CallStatus>('connecting')
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [minimized, setMinimized] = useState(false)

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const socketRef = useRef<Socket | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const callRoomRef = useRef<string>('')

  // Format seconds as mm:ss
  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0')
    const s = (secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const cleanUp = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    localStreamRef.current?.getTracks().forEach(t => t.stop())
    pcRef.current?.close()
    socketRef.current?.disconnect()
  }, [])

  const endCall = useCallback(() => {
    socketRef.current?.emit('call:end', { room: callRoomRef.current })
    cleanUp()
    setStatus('ended')
    setTimeout(onClose, 1500)
  }, [cleanUp, onClose])

  const toggleMute = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const audioTrack = stream.getAudioTracks()[0]
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled
      setIsMuted(!audioTrack.enabled)
    }
  }

  const toggleCamera = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const videoTrack = stream.getVideoTracks()[0]
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled
      setIsCameraOff(!videoTrack.enabled)
    }
  }

  useEffect(() => {
    if (!session?.user?.id) return

    const userId = session.user?.id
    if (!userId) return
    const room = [userId, recipientId].sort().join('_call_')
    callRoomRef.current = room

    let pc: RTCPeerConnection
    let socket: Socket

    const start = async () => {
      // 1. Get local media
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callType === 'video',
        })
        localStreamRef.current = stream
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream
        }
      } catch {
        setStatus('failed')
        return
      }

      // 2. Set up RTCPeerConnection
      pc = new RTCPeerConnection({ iceServers: STUN_SERVERS })
      pcRef.current = pc

      localStreamRef.current!.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current!)
      })

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0]
        }
      }

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setStatus('connected')
          timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000)
        } else if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
          setStatus('ended')
          if (timerRef.current) clearInterval(timerRef.current)
          setTimeout(onClose, 1500)
        }
      }

      // 3. Set up signaling socket
      socket = io(getClientSocketBaseUrl(), {
        path: '/api/socketio',
        addTrailingSlash: false,
        auth: { userId, token: userId },
        transports: ['websocket'],
      })
      socketRef.current = socket

      socket.on('connect', () => {
        socket.emit('call:join', { room, callerId: userId, recipientId, callType })
      })

      socket.on('call:offer', async (data: { offer: RTCSessionDescriptionInit }) => {
        if (!data.offer) return
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer))
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        socket.emit('call:answer', { room, answer })
        setStatus('connected')
      })

      socket.on('call:answer', async (data: { answer: RTCSessionDescriptionInit }) => {
        if (!data.answer) return
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer))
      })

      socket.on('call:ice', async (data: { candidate: RTCIceCandidateInit }) => {
        if (!data.candidate) return
        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate))
        } catch {
          // ignore stale candidates
        }
      })

      socket.on('call:declined', () => {
        setStatus('declined')
        cleanUp()
        setTimeout(onClose, 1500)
      })

      socket.on('call:ended', () => {
        setStatus('ended')
        cleanUp()
        setTimeout(onClose, 1500)
      })

      socket.on('call:ringing', () => {
        setStatus('ringing')
      })

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('call:ice', { room, candidate: event.candidate })
        }
      }

      // 4. Create and send offer (caller side)
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      socket.emit('call:offer', { room, offer, callerId: userId, recipientId, callType })
      setStatus('ringing')
    }

    start()

    return () => {
      cleanUp()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const statusLabel: Record<CallStatus, string> = {
    connecting: 'Connecting…',
    ringing: 'Ringing…',
    connected: formatDuration(callDuration),
    ended: 'Call ended',
    declined: 'Call declined',
    failed: 'Could not start call',
  }

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 bg-gray-900 text-white rounded-full px-4 py-2 shadow-2xl cursor-pointer border border-white/10"
        onClick={() => setMinimized(false)}>
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-sm font-medium">{recipientName}</span>
        <span className="text-xs text-gray-400">{statusLabel[status]}</span>
        <button onClick={e => { e.stopPropagation(); endCall() }}
          className="ml-1 w-7 h-7 flex items-center justify-center rounded-full bg-red-600 hover:bg-red-700 transition">
          <PhoneOff className="w-3.5 h-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className={`relative bg-gray-900 rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col
        ${callType === 'video' ? 'w-[720px] h-[480px]' : 'w-80 h-auto'}`}>

        {/* Video area */}
        {callType === 'video' && (
          <div className="relative flex-1 bg-black">
            {/* Remote video (full) */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            {/* Local video (PiP) */}
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute bottom-3 right-3 w-32 h-24 rounded-xl object-cover border-2 border-white/20 shadow-lg"
            />
          </div>
        )}

        {/* Audio-only / overlay panel */}
        <div className={`flex flex-col items-center ${callType === 'video' ? 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent pt-10 pb-4 px-4' : 'p-8'}`}>
          {/* Avatar */}
          {callType === 'audio' && (
            <div className="w-20 h-20 mb-4 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              {recipientName.charAt(0).toUpperCase()}
            </div>
          )}

          {/* Name + status */}
          <p className="text-white font-semibold text-lg">{recipientName}</p>
          <p className={`text-sm mt-1 ${status === 'connected' ? 'text-green-400 tabular-nums' : 'text-gray-400'}`}>
            {statusLabel[status]}
          </p>

          {/* Controls */}
          <div className="flex items-center gap-4 mt-5">
            {/* Mute */}
            <button
              onClick={toggleMute}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition
                ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-white/10 hover:bg-white/20'}`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
            </button>

            {/* Camera toggle (video calls only) */}
            {callType === 'video' && (
              <button
                onClick={toggleCamera}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition
                  ${isCameraOff ? 'bg-red-600 hover:bg-red-700' : 'bg-white/10 hover:bg-white/20'}`}
                title={isCameraOff ? 'Turn camera on' : 'Turn camera off'}
              >
                {isCameraOff ? <VideoOff className="w-5 h-5 text-white" /> : <Video className="w-5 h-5 text-white" />}
              </button>
            )}

            {/* End call */}
            <button
              onClick={endCall}
              className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center transition shadow-lg"
              title="End call"
            >
              <PhoneOff className="w-6 h-6 text-white" />
            </button>

            {/* Minimize */}
            <button
              onClick={() => setMinimized(true)}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              title="Minimize"
            >
              <Minimize2 className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
