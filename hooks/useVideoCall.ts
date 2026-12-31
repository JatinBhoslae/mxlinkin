/**
 * useVideoCall - React Hook for Video Calling
 * Integrates WebRTC peer connections with WebSocket signaling
 */

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSocket } from './useSocket'
import {
  VideoCallService,
  CallType,
  CallSession,
  IceCandidate,
} from '@/lib/video-call-service'

interface OfferSignal {
  callId: string
  from: string
  offer: RTCSessionDescriptionInit
}

interface AnswerSignal {
  from: string
  answer: RTCSessionDescriptionInit
}

interface IceCandidateSignal {
  from: string
  candidate: IceCandidate
}

export interface UseVideoCallOptions {
  userId: string
  userName: string
  userImage?: string
}

export function useVideoCall({ userId, userName, userImage }: UseVideoCallOptions) {
  const socket = useSocket()
  const serviceRef = useRef<VideoCallService | null>(null)
  const [callSession, setCallSession] = useState<CallSession | null>(null)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map())
  const [isAudioEnabled, setIsAudioEnabled] = useState(true)
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null)

  /**
   * Start call duration timer
   */
  const startCallDurationTimer = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current)
    }

    durationIntervalRef.current = setInterval(() => {
      setCallDuration((prev) => prev + 1)
    }, 1000)
  }, [])

  // Initialize video call service
  useEffect(() => {
    serviceRef.current = new VideoCallService()
    void serviceRef.current.loadIceConfig()
    return () => {
      serviceRef.current?.cleanup()
    }
  }, [])

  // Setup event listeners
  useEffect(() => {
    if (!serviceRef.current) return

    const service = serviceRef.current

    service.on('local-stream-ready', (stream: MediaStream) => {
      setLocalStream(stream)
    })

    service.on('remote-stream', ({ peerId, stream }: { peerId: string; stream: MediaStream }) => {
      setRemoteStreams((prev) => new Map(prev).set(peerId, stream))
    })

    service.on('call-session-created', (session: CallSession) => {
      setCallSession(session)
      startCallDurationTimer()
    })

    service.on('call-ended', () => {
      setCallSession(null)
      setRemoteStreams(new Map())
      setCallDuration(0)
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current)
      }
    })

    service.on('peer-disconnected', ({ peerId }: { peerId: string }) => {
      setRemoteStreams((prev) => {
        const next = new Map(prev)
        next.delete(peerId)
        return next
      })
    })

    service.on('screen-share-started', () => {
      setIsScreenSharing(true)
    })

    service.on('screen-share-stopped', () => {
      setIsScreenSharing(false)
    })

    return () => {
      service.removeAllListeners()
    }
  }, [startCallDurationTimer])

  // Setup WebSocket signaling
  useEffect(() => {
    if (!socket || !serviceRef.current) return

    const service = serviceRef.current

    // Handle incoming call offer
    socket.on('call:offer', async (data: OfferSignal) => {
      try {
        const { callId, from, offer } = data
        await service.loadIceConfig()
        const answer = await service.createAnswer(from, offer, callId)
        socket.emit('call:answer', { callId, to: from, answer })
      } catch (error) {
        console.error('Error handling call offer:', error)
      }
    })

    // Handle incoming answer
    socket.on('call:answer', async (data: AnswerSignal) => {
      try {
        const { from, answer } = data
        await service.handleAnswer(from, answer)
      } catch (error) {
        console.error('Error handling call answer:', error)
      }
    })

    // Handle ICE candidate
    socket.on('call:ice-candidate', async (data: IceCandidateSignal) => {
      try {
        const { from, candidate } = data
        await service.addIceCandidate(from, candidate)
      } catch (error) {
        console.error('Error adding ICE candidate:', error)
      }
    })

    // Handle call rejection
    socket.on('call:rejected', () => {
      setCallSession(null)
    })

    return () => {
      socket.off('call:offer')
      socket.off('call:answer')
      socket.off('call:ice-candidate')
      socket.off('call:rejected')
    }
  }, [socket])

  /**
   * Initiate outgoing call
   */
  const initiateCall = useCallback(
    async (peerId: string, peerName: string, peerImage?: string, callType = CallType.ONE_TO_ONE) => {
      try {
        if (!socket || !serviceRef.current) {
          throw new Error('Socket or service not initialized')
        }

        const service = serviceRef.current
        await service.loadIceConfig()

        // Get local stream
        const stream = await service.getLocalStream(true, true)
        setLocalStream(stream)

        // Create call session
        const callId = `${userId}-${peerId}-${Date.now()}`
        const session = service.createCallSession(
          callId,
          callType,
          userId,
          userName,
          [
            {
              userId: peerId,
              userName: peerName,
              userImage: peerImage,
              isAudioEnabled: true,
              isVideoEnabled: true,
              isSpeaking: false,
            },
          ]
        )

        // Create WebRTC offer
        const offer = await service.createOffer(peerId, callId)

        // Send offer via WebSocket
        socket.emit('call:initiate', {
          callId,
          to: peerId,
          toName: peerName,
          fromName: userName,
          fromImage: userImage,
          offer,
        })

        return session
      } catch (error) {
        console.error('Error initiating call:', error)
        throw error
      }
    },
    [userId, userName, userImage, socket]
  )

  /**
   * Answer incoming call
   */
  const answerCall = useCallback(async (_callId: string, _from: string) => {
    try {
      void _callId
      void _from

      if (!serviceRef.current) {
        throw new Error('Service not initialized')
      }

      const service = serviceRef.current
      await service.loadIceConfig()

      // Get local stream
      const stream = await service.getLocalStream(true, true)
      setLocalStream(stream)
    } catch (error) {
      console.error('Error answering call:', error)
      throw error
    }
  }, [])

  /**
   * Reject call
   */
  const rejectCall = useCallback(
    async (callId: string, from: string) => {
      if (!socket) return
      socket.emit('call:reject', { callId, to: from })
      setCallSession(null)
    },
    [socket]
  )

  /**
   * End call
   */
  const endCall = useCallback(async () => {
    try {
      if (!serviceRef.current || !callSession) return

      const service = serviceRef.current
      await service.endCall(callSession.callId)

      // Notify other peer
      if (socket) {
        socket.emit('call:end', { callId: callSession.callId })
      }

      setCallSession(null)
      setRemoteStreams(new Map())
    } catch (error) {
      console.error('Error ending call:', error)
    }
  }, [callSession, socket])

  /**
   * Toggle audio
   */
  const toggleAudio = useCallback((enabled: boolean) => {
    if (serviceRef.current) {
      serviceRef.current.toggleAudio(enabled)
      setIsAudioEnabled(enabled)
    }
  }, [])

  /**
   * Toggle video
   */
  const toggleVideo = useCallback((enabled: boolean) => {
    if (serviceRef.current) {
      serviceRef.current.toggleVideo(enabled)
      setIsVideoEnabled(enabled)
    }
  }, [])

  /**
   * Start screen sharing
   */
  const startScreenShare = useCallback(async () => {
    try {
      if (!callSession?.participants.size) {
        throw new Error('No active call')
      }

      const firstPeer = Array.from(callSession.participants.keys())[0]
      if (serviceRef.current) {
        await serviceRef.current.startScreenShare(firstPeer)
      }
    } catch (error) {
      console.error('Error starting screen share:', error)
    }
  }, [callSession])

  /**
   * Stop screen sharing
   */
  const stopScreenShare = useCallback(async () => {
    try {
      if (!callSession?.participants.size) {
        throw new Error('No active call')
      }

      const firstPeer = Array.from(callSession.participants.keys())[0]
      if (serviceRef.current) {
        await serviceRef.current.stopScreenShare(firstPeer)
      }
    } catch (error) {
      console.error('Error stopping screen share:', error)
    }
  }, [callSession])

  /**
   * Get connection stats
   */
  const getStats = useCallback(async () => {
    if (!callSession?.participants.size || !serviceRef.current) {
      return null
    }

    const firstPeer = Array.from(callSession.participants.keys())[0]
    return serviceRef.current.getConnectionStats(firstPeer)
  }, [callSession])

  return {
    callSession,
    localStream,
    remoteStreams,
    isAudioEnabled,
    isVideoEnabled,
    isScreenSharing,
    callDuration,
    initiateCall,
    answerCall,
    rejectCall,
    endCall,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    getStats,
  }
}
