/**
 * Video Call Service - WebRTC PeerConnection Management
 * Handles peer-to-peer and group video/audio calls
 */

import { EventEmitter } from 'events'

export enum CallStatus {
  IDLE = 'IDLE',
  INITIATING = 'INITIATING',
  RINGING = 'RINGING',
  CONNECTED = 'CONNECTED',
  IN_CALL = 'IN_CALL',
  ENDING = 'ENDING',
  ENDED = 'ENDED',
}

export enum CallType {
  ONE_TO_ONE = 'ONE_TO_ONE',
  GROUP = 'GROUP',
  SCREEN_SHARE = 'SCREEN_SHARE',
}

export interface CallParticipant {
  userId: string
  userName: string
  userImage?: string
  peerId?: string
  stream?: MediaStream
  isAudioEnabled: boolean
  isVideoEnabled: boolean
  isSpeaking: boolean
}

export interface CallSession {
  callId: string
  callType: CallType
  initiatorId: string
  initiatorName: string
  participants: Map<string, CallParticipant>
  status: CallStatus
  startedAt?: Date
  endedAt?: Date
}

export interface IceCandidate {
  candidate: string
  sdpMLineIndex: number
  sdpMid: string
}

const FALLBACK_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

export class VideoCallService extends EventEmitter {
  private peerConnections: Map<string, RTCPeerConnection> = new Map()
  private callSessions: Map<string, CallSession> = new Map()
  private iceServers: RTCIceServer[] = FALLBACK_ICE_SERVERS
  private localStream?: MediaStream
  private screenStream?: MediaStream

  /**
   * Load ICE config from the server (feature-flag-aware; includes TURN when enabled).
   * Falls back to free STUN servers if the endpoint is unreachable.
   */
  async loadIceConfig(): Promise<void> {
    try {
      const res = await fetch('/api/calls/ice-config')
      if (!res.ok) return
      const data = await res.json() as { iceServers?: RTCIceServer[] }
      if (Array.isArray(data.iceServers) && data.iceServers.length > 0) {
        this.iceServers = data.iceServers
      }
    } catch {
      // Keep fallback STUN servers
    }
  }

  /**
   * Initialize local media (camera/microphone)
   */
  async getLocalStream(
    audio = true,
    video = true,
    videoDimensions = { width: 1280, height: 720 }
  ): Promise<MediaStream> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audio ? { echoCancellation: true, noiseSuppression: true } : false,
        video: video
          ? {
              width: videoDimensions.width,
              height: videoDimensions.height,
              facingMode: 'user',
            }
          : false,
      })

      this.localStream = stream
      this.emit('local-stream-ready', stream)
      return stream
    } catch (error) {
      console.error('Error accessing media devices:', error)
      throw error
    }
  }

  /**
   * Get screen stream for screen sharing
   */
  async getScreenStream(): Promise<MediaStream> {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      })

      this.screenStream = stream
      this.emit('screen-stream-ready', stream)
      return stream
    } catch (error) {
      console.error('Error accessing screen:', error)
      throw error
    }
  }

  /**
   * Create a new call session
   */
  createCallSession(
    callId: string,
    callType: CallType,
    initiatorId: string,
    initiatorName: string,
    initialParticipants: CallParticipant[] = []
  ): CallSession {
    const session: CallSession = {
      callId,
      callType,
      initiatorId,
      initiatorName,
      participants: new Map(),
      status: CallStatus.INITIATING,
    }

    // Add initial participants
    initialParticipants.forEach((p) => {
      session.participants.set(p.userId, p)
    })

    this.callSessions.set(callId, session)
    this.emit('call-session-created', session)
    return session
  }

  /**
   * Create RTCPeerConnection with another peer
   */
  async createPeerConnection(peerId: string, callId: string): Promise<RTCPeerConnection> {
    const peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers,
    })

    // Add local stream tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, this.localStream!)
      })
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.emit('ice-candidate', {
          peerId,
          callId,
          candidate: event.candidate.toJSON(),
        })
      }
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      this.emit('remote-stream', {
        peerId,
        callId,
        stream: event.streams[0],
      })
    }

    // Handle connection state change
    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState
      console.log(`Connection state with ${peerId}: ${state}`)

      if (state === 'failed' || state === 'disconnected' || state === 'closed') {
        this.closePeerConnection(peerId)
      }
    }

    // Handle ICE connection state change
    peerConnection.oniceconnectionstatechange = () => {
      const state = peerConnection.iceConnectionState
      console.log(`ICE connection state with ${peerId}: ${state}`)
    }

    this.peerConnections.set(peerId, peerConnection)
    return peerConnection
  }

  /**
   * Create offer for peer
   */
  async createOffer(peerId: string, callId: string): Promise<RTCSessionDescriptionInit> {
    let peerConnection = this.peerConnections.get(peerId)

    if (!peerConnection) {
      peerConnection = await this.createPeerConnection(peerId, callId)
    }

    const offer = await peerConnection.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    })

    await peerConnection.setLocalDescription(offer)
    return offer
  }

  /**
   * Create answer for peer
   */
  async createAnswer(
    peerId: string,
    offer: RTCSessionDescriptionInit,
    callId: string
  ): Promise<RTCSessionDescriptionInit> {
    let peerConnection = this.peerConnections.get(peerId)

    if (!peerConnection) {
      peerConnection = await this.createPeerConnection(peerId, callId)
    }

    await peerConnection.setRemoteDescription(offer)
    const answer = await peerConnection.createAnswer()
    await peerConnection.setLocalDescription(answer)
    return answer
  }

  /**
   * Handle remote answer
   */
  async handleAnswer(peerId: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const peerConnection = this.peerConnections.get(peerId)
    if (!peerConnection) {
      throw new Error(`No peer connection for ${peerId}`)
    }

    await peerConnection.setRemoteDescription(answer)
  }

  /**
   * Add ICE candidate
   */
  async addIceCandidate(peerId: string, candidateData: IceCandidate): Promise<void> {
    const peerConnection = this.peerConnections.get(peerId)
    if (!peerConnection) {
      throw new Error(`No peer connection for ${peerId}`)
    }

    try {
      const candidate = new RTCIceCandidate(candidateData)
      await peerConnection.addIceCandidate(candidate)
    } catch (error) {
      console.error('Error adding ICE candidate:', error)
    }
  }

  /**
   * Toggle audio
   */
  toggleAudio(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = enabled
      })
      this.emit('audio-toggled', enabled)
    }
  }

  /**
   * Toggle video
   */
  toggleVideo(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach((track) => {
        track.enabled = enabled
      })
      this.emit('video-toggled', enabled)
    }
  }

  /**
   * Start screen sharing
   */
  async startScreenShare(peerId: string): Promise<void> {
    try {
      const screenStream = await this.getScreenStream()
      const peerConnection = this.peerConnections.get(peerId)

      if (!peerConnection) {
        throw new Error(`No peer connection for ${peerId}`)
      }

      // Replace video track
      const screenTrack = screenStream.getVideoTracks()[0]
      const sender = peerConnection.getSenders().find((s) => s.track?.kind === 'video')

      if (sender) {
        await sender.replaceTrack(screenTrack)
        this.emit('screen-share-started', { peerId })

        // Handle screen share ended
        screenTrack.onended = () => {
          this.stopScreenShare(peerId)
        }
      }
    } catch (error) {
      console.error('Error starting screen share:', error)
      throw error
    }
  }

  /**
   * Stop screen sharing
   */
  async stopScreenShare(peerId: string): Promise<void> {
    try {
      const screenStream = this.screenStream
      if (screenStream) {
        screenStream.getTracks().forEach((track) => track.stop())
        this.screenStream = undefined
      }

      const peerConnection = this.peerConnections.get(peerId)
      if (!peerConnection || !this.localStream) {
        throw new Error('Invalid peer connection or local stream')
      }

      // Replace screen track back with camera
      const videoTrack = this.localStream.getVideoTracks()[0]
      const sender = peerConnection.getSenders().find((s) => s.track?.kind === 'video')

      if (sender && videoTrack) {
        await sender.replaceTrack(videoTrack)
        this.emit('screen-share-stopped', { peerId })
      }
    } catch (error) {
      console.error('Error stopping screen share:', error)
    }
  }

  /**
   * End peer connection
   */
  async endCall(callId: string): Promise<void> {
    const session = this.callSessions.get(callId)
    if (!session) return

    // Close all peer connections
    for (const [peerId] of this.peerConnections) {
      this.closePeerConnection(peerId)
    }

    // Update session status
    session.status = CallStatus.ENDED
    session.endedAt = new Date()

    this.emit('call-ended', session)
  }

  /**
   * Close single peer connection
   */
  private closePeerConnection(peerId: string): void {
    const peerConnection = this.peerConnections.get(peerId)
    if (peerConnection) {
      peerConnection.close()
      this.peerConnections.delete(peerId)
      this.emit('peer-disconnected', { peerId })
    }
  }

  /**
   * Get connection stats
   */
  async getConnectionStats(peerId: string): Promise<RTCStatsReport | null> {
    const peerConnection = this.peerConnections.get(peerId)
    if (!peerConnection) return null

    return peerConnection.getStats()
  }

  /**
   * Update participant status
   */
  updateParticipantStatus(
    callId: string,
    userId: string,
    status: {
      isAudioEnabled?: boolean
      isVideoEnabled?: boolean
      isSpeaking?: boolean
    }
  ): void {
    const session = this.callSessions.get(callId)
    if (!session) return

    const participant = session.participants.get(userId)
    if (participant) {
      Object.assign(participant, status)
      this.emit('participant-status-changed', { callId, userId, status })
    }
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    // Stop all local streams
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop())
      this.localStream = undefined
    }

    if (this.screenStream) {
      this.screenStream.getTracks().forEach((track) => track.stop())
      this.screenStream = undefined
    }

    // Close all peer connections
    for (const [peerId] of this.peerConnections) {
      this.closePeerConnection(peerId)
    }

    this.callSessions.clear()
  }
}
