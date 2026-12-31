'use client'

import { FC, useEffect, useRef } from 'react'
import { useVideoCall } from '@/hooks/useVideoCall'
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Share2, MonitorOff, X } from 'lucide-react'

interface VideoCallComponentProps {
  userId: string
  userName: string
  userImage?: string
  peerId: string
  peerName: string
  peerImage?: string
  onEnd?: () => void
}

export const VideoCallComponent: FC<VideoCallComponentProps> = ({
  userId,
  userName,
  userImage,
  peerId,
  peerName,
  peerImage,
  onEnd,
}) => {
  const {
    callSession,
    localStream,
    remoteStreams,
    isAudioEnabled,
    isVideoEnabled,
    isScreenSharing,
    callDuration,
    endCall,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
  } = useVideoCall({ userId, userName, userImage })

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)

  // Update local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  // Update remote video stream
  useEffect(() => {
    if (remoteVideoRef.current && remoteStreams.size > 0) {
      const remoteStream = Array.from(remoteStreams.values())[0]
      remoteVideoRef.current.srcObject = remoteStream
    }
  }, [remoteStreams])

  const handleEndCall = async () => {
    await endCall()
    onEnd?.()
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    }
    return `${minutes}:${String(secs).padStart(2, '0')}`
  }

  return (
    <div className="bg-gray-900 rounded-xl overflow-hidden shadow-2xl">
      {/* Main Video Container */}
      <div className="relative w-full aspect-video bg-black">
        {/* Remote Video */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        {/* Local Video (Picture-in-Picture) */}
        <div className="absolute bottom-4 right-4 w-32 h-24 bg-gray-800 rounded-lg overflow-hidden border-2 border-white shadow-lg">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover mirror"
          />
        </div>

        {/* Call Duration Badge */}
        <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-2 rounded-lg font-mono text-sm">
          {formatDuration(callDuration)}
        </div>

        {/* Call Info */}
        <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white px-3 py-2 rounded-lg text-sm">
          {peerName}
        </div>

        {/* Control Bar */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
          {/* Mute Audio */}
          <button
            onClick={() => toggleAudio(!isAudioEnabled)}
            className={`p-3 rounded-full transition ${
              isAudioEnabled
                ? 'bg-gray-600 hover:bg-gray-700 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
            title={isAudioEnabled ? 'Mute' : 'Unmute'}
          >
            {isAudioEnabled ? <Mic size={20} /> : <MicOff size={20} />}
          </button>

          {/* Toggle Video */}
          <button
            onClick={() => toggleVideo(!isVideoEnabled)}
            className={`p-3 rounded-full transition ${
              isVideoEnabled
                ? 'bg-gray-600 hover:bg-gray-700 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
            title={isVideoEnabled ? 'Stop Video' : 'Start Video'}
          >
            {isVideoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
          </button>

          {/* Screen Share */}
          <button
            onClick={isScreenSharing ? stopScreenShare : startScreenShare}
            className={`p-3 rounded-full transition ${
              isScreenSharing
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-600 hover:bg-gray-700 text-white'
            }`}
            title={isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
          >
            {isScreenSharing ? <MonitorOff size={20} /> : <Share2 size={20} />}
          </button>

          {/* End Call */}
          <button
            onClick={handleEndCall}
            className="p-3 rounded-full bg-red-600 hover:bg-red-700 text-white transition"
            title="End Call"
          >
            <PhoneOff size={20} />
          </button>
        </div>
      </div>

      {/* Info Bar */}
      <div className="bg-gray-800 px-4 py-3 flex justify-between items-center text-white text-sm">
        <div>
          <p className="font-semibold">{peerName}</p>
          <p className="text-gray-400">Call in progress</p>
        </div>
        <div className="text-right">
          <p className="font-semibold">{formatDuration(callDuration)}</p>
          <p className="text-gray-400">
            {isVideoEnabled ? '📹' : ''} {isAudioEnabled ? '🔊' : ''} {isScreenSharing ? '📺' : ''}
          </p>
        </div>
      </div>
    </div>
  )
}
