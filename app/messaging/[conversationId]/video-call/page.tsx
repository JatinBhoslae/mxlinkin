'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'
import io, { Socket } from 'socket.io-client'
import { getClientSocketBaseUrl } from '@/lib/socket-config'

interface VideoCallUser {
  id: string,
  name: string
  photoUrl?: string
}

interface VideoCallState {
  callId: string,
  callerId: string,
  recipientId: string,
  status: 'ringing' | 'active' | 'ended' | 'failed'
  startedAt?: string
  endedAt?: string
}

export default function VideoCallPage() {
  const params = useParams() || {}
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const conversationId = (params?.conversationId as string) || ''

  // Refs for video elements
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const socketRef = useRef<Socket | null>(null)
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)

  // State
  const [callState, setCallState] = useState<VideoCallState | null>(null)
  const [remoteUser, setRemoteUser] = useState<VideoCallUser | null>(null)
  const [localUser, setLocalUser] = useState<VideoCallUser | null>(null)
  const [isMicMuted, setIsMicMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [loading, setLoading] = useState(true)

  // Initialize WebRTC and Socket.io
  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    initializeCall()
  }, [session, router])

  // Update call duration timer
  useEffect(() => {
    if (callState?.status !== 'active') return

    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [callState?.status])

  const initializeCall = async () => {
    try {
      setLoading(true)

      // Get user data
      const userResponse = await fetch('/api/user/profile')
      const userData = await userResponse.json()
      setLocalUser({
        id: userData.id,
        name: userData.name,
        photoUrl: userData.photoUrl
      })

      // Initialize Socket.io
      const socket = io(getClientSocketBaseUrl(), {
        path: '/api/socketio',
        addTrailingSlash: false,
        transports: ['websocket', 'polling'],
      })

      socketRef.current = socket

      // Socket event listeners
      socket.on('call:initiated', handleCallInitiated)
      socket.on('call:answered', handleCallAnswered)
      socket.on('call:rejected', handleCallRejected)
      socket.on('call:ended', handleCallEnded)
      socket.on('webrtc:offer', handleWebRTCOffer)
      socket.on('webrtc:answer', handleWebRTCAnswer)
      socket.on('webrtc:ice-candidate', handleICECandidate)

      // Initialize local media
      await initializeLocalMedia()

      // Notify server about call
      socket.emit('call:ready', {
        conversationId,
        userId: userData.id
      })
    } catch (error) {
      showToast('Failed to initialize call', 'error')
      router.back()
    } finally {
      setLoading(false)
    }
  }
  const initializeLocalMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: true
      })

      localStreamRef.current = stream

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }
    } catch (error) {
      console.error('Failed to access media devices:', error)
      showToast('Unable to access camera/microphone. Check permissions.', 'error')
    }
  }

  const initializePeerConnection = () => {
    const peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
      ]
    })

    // Add local stream tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStreamRef.current!)
      })
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0]
      }
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit('webrtc:ice-candidate', {
          conversationId,
          candidate: event.candidate
        })
      }
    }

    peerConnectionRef.current = peerConnection
    return peerConnection
  }

  const createOffer = async () => {
    const peerConnection = initializePeerConnection()
    const offer = await peerConnection.createOffer()
    await peerConnection.setLocalDescription(offer)

    socketRef.current?.emit('webrtc:offer', {
      conversationId,
      offer
    })
  }

  const createAnswer = async (offer: RTCSessionDescriptionInit) => {
    const peerConnection = initializePeerConnection()
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer))
    const answer = await peerConnection.createAnswer()
    await peerConnection.setLocalDescription(answer)

    socketRef.current?.emit('webrtc:answer', {
      conversationId,
      answer
    })
  }

  const handleCallInitiated = (data: any) => {
    setCallState(data)
    setRemoteUser(data.caller)
  }

  const handleCallAnswered = async (data: any) => {
    setCallState(data)
    if (peerConnectionRef.current) {
      await peerConnectionRef.current.setRemoteDescription(
        new RTCSessionDescription(data.answer)
      )
    }
  }

  const handleCallRejected = () => {
    showToast('Call was rejected', 'info')
    router.back()
  }

  const handleCallEnded = () => {
    setCallState((prev) => prev ? { ...prev, status: 'ended' } : null)
    endCall()
  }

  const handleWebRTCOffer = async (data: any) => {
    await createAnswer(data.offer)
  }

  const handleWebRTCAnswer = async (data: any) => {
    if (peerConnectionRef.current) {
      await peerConnectionRef.current.setRemoteDescription(
        new RTCSessionDescription(data.answer)
      )
    }
  }

  const handleICECandidate = async (data: any) => {
    if (peerConnectionRef.current && data.candidate) {
      await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate))
    }
  }

  const toggleMicrophone = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled
      })
      setIsMicMuted(!isMicMuted)
    }
  }

  const toggleCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled
      })
      setIsCameraOff(!isCameraOff)
    }
  }

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        } as MediaTrackConstraints
      } as DisplayMediaStreamOptions)

      const screenTrack = screenStream.getVideoTracks()[0]

      if (peerConnectionRef.current) {
        const sender = peerConnectionRef.current
          .getSenders()
          .find((s) => s.track?.kind === 'video')

        if (sender) {
          await sender.replaceTrack(screenTrack)
          setIsScreenSharing(true)

          screenTrack.onended = () => {
            if (localStreamRef.current) {
              const videoTrack = localStreamRef.current.getVideoTracks()[0]
              sender.replaceTrack(videoTrack)
            }
            setIsScreenSharing(false)
          }
        }
      }
    } catch (error) {
      console.error('Screen sharing failed:', error)
      showToast('Failed to share screen', 'error')
    }
  }

  const endCall = async () => {
    // Stop all tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop())
    }

    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close()
    }

    // Notify server
    socketRef.current?.emit('call:end', { conversationId })

    // Disconnect socket
    socketRef.current?.disconnect()

    // Redirect
    router.push('/messaging')
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-600 border-t-white mx-auto mb-4"></div>
          <p className="text-white">Initializing video call...</p>
        </div>
      </div>
    )
  }

  const isCallActive = callState?.status === 'active'

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      {/* Video Container */}
      <div className="relative w-full h-screen">
        {/* Remote Video (main) */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover bg-gray-900"
        />

        {/* Local Video (pip) */}
        <div className="absolute bottom-6 right-6 w-48 h-32 rounded-lg overflow-hidden shadow-2xl border-2 border-gray-700 bg-gray-900">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover transform scale-x-[-1]"
          />
          {isCameraOff && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
              <div className="text-center">
                <svg className="w-8 h-8 mx-auto mb-2 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zm10 2v4m0 0v4m0-4h4m0 0h4m0 0v4m0 0v4m0-4h-4" />
                </svg>
                <span className="text-xs opacity-70">Camera off</span>
              </div>
            </div>
          )}
        </div>

        {/* Call Info Bar */}
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/60 to-transparent p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-semibold">{remoteUser?.name || 'Connecting...'}</h1>
              {isCallActive && (
                <div className="text-sm text-gray-300 mt-1">{formatDuration(callDuration)}</div>
              )}
            </div>
            <Link
              href="/messaging"
              className="text-gray-300 hover:text-white"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
          <div className="flex justify-center gap-4">
            {/* Microphone Toggle */}
            <button
              onClick={toggleMicrophone}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                isMicMuted
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-gray-700 hover:bg-gray-600'
              }`}
              title={isMicMuted ? 'Unmute' : 'Mute'}
            >
              {isMicMuted ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.353 5.361L6.734 8.74A4 4 0 1014.059 9M2 5a2 2 0 11-4 0 2 2 0 014 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                </svg>
              )}
            </button>

            {/* Camera Toggle */}
            <button
              onClick={toggleCamera}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                isCameraOff
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-gray-700 hover:bg-gray-600'
              }`}
              title={isCameraOff ? 'Turn on camera' : 'Turn off camera'}
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zm12-2v8H4V4h12z" />
              </svg>
            </button>

            {/* Screen Share */}
            <button
              onClick={startScreenShare}
              disabled={!isCallActive}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                isScreenSharing
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-gray-700 hover:bg-gray-600'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
              title="Share screen"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4z" />
              </svg>
            </button>

            {/* End Call */}
            <button
              onClick={endCall}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 transition-colors"
              title="End call"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L9.9 4.05a7 7 0 00-9.9 0zM9 13a4 4 0 100-8 4 4 0 000 8z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}