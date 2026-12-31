'use client'

import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useLiveStream } from '@/hooks/use-socket'
import { captureLiveMicrophone } from '@/lib/live-microphone'
import EmojiReactions, { EmojiType } from '@/components/emoji-reactions'
import { RecordingControls } from '@/components/recording-controls'
import StreamAnalyticsDashboard from '@/components/stream-analytics-dashboard'
import { Modal } from '@/components/ui/Modal'
import { 
  Video, VideoOff, Mic, MicOff, MonitorUp, Users, 
  MessageSquare, X, Send, Settings, PhoneOff 
} from 'lucide-react'

interface LiveStreamClientProps {
  eventId: string
}

interface Viewer {
  id: string
  name: string
  image?: string
}

interface ChatMessage {
  id: string
  userId: string
  userName: string
  userImage?: string
  message: string
  timestamp: string
}

export default function LiveStreamClient({ eventId }: LiveStreamClientProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  
  // Socket.io real-time features
  const { 
    isConnected: socketConnected,
    viewerCount: liveViewerCount,
    messages: liveMessages,
    reactions: liveReactions,
    sendMessage: sendSocketMessage,
    sendReaction,
    updateStreamStatus
  } = useLiveStream(`event-${eventId}`)
  
  const [isStreaming, setIsStreaming] = useState(false)
  const [organizerId, setOrganizerId] = useState<string | null>(null)
  const isBroadcaster = organizerId !== null && organizerId === session?.user?.id
  const [isMicMuted, setIsMicMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [showChat, setShowChat] = useState(true)
  const [loading, setLoading] = useState(true)
  const [eventTitle, setEventTitle] = useState('')
  const [showEndStreamModal, setShowEndStreamModal] = useState(false)

  useEffect(() => {
    fetchEventDetails()
  }, [eventId])

  useEffect(() => {
    if (isStreaming && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = new MediaStream(streamRef.current.getVideoTracks())
    }
  }, [isStreaming])

  const fetchEventDetails = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/events/${eventId}`)
      if (res.ok) {
        const data = await res.json()
        setEventTitle(data.title || 'Live Event')
        setOrganizerId(data.organizerId ?? null)
      }
    } catch (error) {
      console.error('Failed to fetch event:', error)
    }
    setLoading(false)
  }

  const startBroadcast = async () => {
    try {
      // Get user media
      const stream = await captureLiveMicrophone({ width: 1920, height: 1080 })

      streamRef.current = stream

      setIsStreaming(true)
      
      // Notify server that broadcast started
      await fetch(`/api/events/${eventId}/live/start`, {
        method: 'POST'
      })
    } catch (error) {
      console.error('Failed to start broadcast:', error)
      alert(error instanceof Error && !(error instanceof DOMException)
        ? error.message
        : 'Could not access camera/microphone. Please check permissions.')
    }
  }

  const stopBroadcast = async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    setIsStreaming(false)
    
    // Notify server that broadcast ended
    await fetch(`/api/events/${eventId}/live/stop`, {
      method: 'POST'
    })
  }

  const toggleMic = () => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled
      })
      setIsMicMuted(!isMicMuted)
    }
  }

  const toggleCamera = () => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled
      })
      setIsCameraOff(!isCameraOff)
    }
  }

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' },
          audio: false
        } as DisplayMediaStreamOptions)

        const screenTrack = screenStream.getVideoTracks()[0]
        
        if (streamRef.current && videoRef.current) {
          const sender = streamRef.current.getVideoTracks()[0]
          streamRef.current.removeTrack(sender)
          streamRef.current.addTrack(screenTrack)
          videoRef.current.srcObject = new MediaStream(streamRef.current.getVideoTracks())
          
          screenTrack.onended = () => {
            setIsScreenSharing(false)
          }
        }

        setIsScreenSharing(true)
      } catch (error) {
        console.error('Failed to share screen:', error)
      }
    } else {
      // Switch back to camera
      try {
        const cameraStream = await navigator.mediaDevices.getUserMedia({
          video: true
        })
        
        const cameraTrack = cameraStream.getVideoTracks()[0]
        
        if (streamRef.current && videoRef.current) {
          const sender = streamRef.current.getVideoTracks()[0]
          streamRef.current.removeTrack(sender)
          streamRef.current.addTrack(cameraTrack)
          videoRef.current.srcObject = new MediaStream(streamRef.current.getVideoTracks())
        }

        setIsScreenSharing(false)
      } catch (error) {
        console.error('Failed to switch to camera:', error)
      }
    }
  }

  const sendChatMessage = () => {
    if (!newMessage.trim()) return
    
    // Send via Socket.io for real-time delivery
    sendSocketMessage(newMessage.trim())
    setNewMessage('')
  }

  const handleEndStream = async () => {
    await stopBroadcast()
    router.push(`/events/${eventId}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Top Bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              {isStreaming && (
                <span className="flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              )}
              <h1 className="text-lg font-semibold text-white">{eventTitle}</h1>
            </div>
            {isStreaming && (
              <div className="flex items-center space-x-2 text-gray-300">
                <Users className="w-4 h-4" />
                <span className="text-sm">{liveViewerCount} viewers</span>
                {socketConnected && (
                  <span className="ml-2 h-2 w-2 rounded-full bg-green-500" title="Live connected" />
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => router.push(`/events/${eventId}`)}
            className="text-gray-400 hover:text-white transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 flex flex-col bg-black">
          {/* Video Player */}
          <div className="flex-1 flex items-center justify-center relative">
            {isStreaming || !isBroadcaster ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  muted={isBroadcaster}
                  playsInline
                  className="w-full h-full object-contain"
                />
                
                {/* Emoji Reactions - floating button */}
                <div className="absolute bottom-6 right-6 z-30">
                  <EmojiReactions
                    onReaction={(emoji: EmojiType) => sendReaction(emoji)}
                    reactions={liveReactions}
                  />
                </div>
              </>
            ) : (
              <div className="text-center">
                <Video className="w-24 h-24 text-gray-600 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-white mb-2">
                  Ready to go live?
                </h2>
                <p className="text-gray-400 mb-6">
                  Start broadcasting to your event attendees
                </p>
                <button
                  onClick={startBroadcast}
                  className="bg-red-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-red-700 transition"
                >
                  Start Broadcast
                </button>
              </div>
            )}
          </div>

          {/* Controls */}
          {isBroadcaster && isStreaming && (
            <div className="bg-gray-800 border-t border-gray-700 px-6 py-4">
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={toggleMic}
                  className={`p-4 rounded-full transition ${
                    isMicMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  {isMicMuted ? (
                    <MicOff className="w-5 h-5 text-white" />
                  ) : (
                    <Mic className="w-5 h-5 text-white" />
                  )}
                </button>

                <button
                  onClick={toggleCamera}
                  className={`p-4 rounded-full transition ${
                    isCameraOff ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  {isCameraOff ? (
                    <VideoOff className="w-5 h-5 text-white" />
                  ) : (
                    <Video className="w-5 h-5 text-white" />
                  )}
                </button>

                <button
                  onClick={toggleScreenShare}
                  className={`p-4 rounded-full transition ${
                    isScreenSharing ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <MonitorUp className="w-5 h-5 text-white" />
                </button>

                <button
                  onClick={() => setShowEndStreamModal(true)}
                  className="p-4 rounded-full bg-red-600 hover:bg-red-700 transition ml-4"
                >
                  <PhoneOff className="w-5 h-5 text-white" />
                </button>
              </div>
              
              {/* Recording Controls */}
              <div className="mt-4 flex justify-center">
                <RecordingControls
                  stream={streamRef.current}
                  streamId={`event-${eventId}`}
                  streamType="event"
                  streamTitle={`Event ${eventId} Live Stream`}
                />
              </div>
            </div>
          )}
          
          {/* Analytics Dashboard - Only visible to broadcaster */}
          {isBroadcaster && isStreaming && (
            <div className="px-6 pb-6">
              <StreamAnalyticsDashboard 
                streamId={`event-${eventId}`}
                streamType="event"
              />
            </div>
          )}
        </div>

        {/* Chat Sidebar */}
        {showChat && (
          <div className="w-96 bg-gray-800 border-l border-gray-700 flex flex-col">
            {/* Chat Header */}
            <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-gray-400" />
                <h3 className="font-semibold text-white">Live Chat</h3>
              </div>
              <button
                onClick={() => setShowChat(false)}
                className="text-gray-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {liveMessages.length === 0 && (
                <div className="text-center text-gray-500 text-sm py-8">
                  No messages yet. Start the conversation!
                </div>
              )}
              {liveMessages.map((msg) => (
                <div key={msg.id} className="flex items-start space-x-2">
                  <img
                    src={msg.userImage || '/default-avatar.png'}
                    alt={msg.userName}
                    className="w-8 h-8 rounded-full"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline space-x-2">
                      <span className="font-semibold text-sm text-white">{msg.userName}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 mt-1">{msg.message}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-gray-700">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                  placeholder="Send a message..."
                  className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={sendChatMessage}
                  disabled={!newMessage.trim()}
                  className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Show Chat Button (when hidden) */}
        {!showChat && (
          <button
            onClick={() => setShowChat(true)}
            className="absolute top-20 right-4 bg-gray-800 text-white p-3 rounded-full shadow-lg hover:bg-gray-700 transition"
          >
            <MessageSquare className="w-6 h-6" />
          </button>
        )}
      </div>

      <Modal
        isOpen={showEndStreamModal}
        onClose={() => setShowEndStreamModal(false)}
        title="End live stream?"
      >
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to end this live stream? This cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowEndStreamModal(false)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Continue Streaming
          </button>
          <button
            onClick={async () => {
              setShowEndStreamModal(false)
              await handleEndStream()
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            End Stream
          </button>
        </div>
      </Modal>
    </div>
  )
}
