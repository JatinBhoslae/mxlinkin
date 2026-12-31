'use client'

import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useLiveStream } from '@/hooks/use-socket'
import EmojiReactions, { EmojiType } from '@/components/emoji-reactions'
import { RecordingControls } from '@/components/recording-controls'
import StreamAnalyticsDashboard from '@/components/stream-analytics-dashboard'
import { Modal } from '@/components/ui/Modal'
import { 
  Video, VideoOff, Mic, MicOff, MonitorUp, Users, 
  MessageSquare, X, Send, PhoneOff, BookOpen 
} from 'lucide-react'

interface CourseLiveStreamClientProps {
  courseId: string
}

interface ChatMessage {
  id: string
  userId: string
  userName: string
  userImage?: string
  message: string
  timestamp: string
}

export default function CourseLiveStreamClient({ courseId }: CourseLiveStreamClientProps) {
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
  } = useLiveStream(`course-${courseId}`)
  
  const [isStreaming, setIsStreaming] = useState(false)
  const [isInstructor, setIsInstructor] = useState(false)
  const [isMicMuted, setIsMicMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [showChat, setShowChat] = useState(true)
  const [loading, setLoading] = useState(true)
  const [courseTitle, setCourseTitle] = useState('')
  const [showEndStreamModal, setShowEndStreamModal] = useState(false)

  useEffect(() => {
    fetchCourseDetails()
  }, [courseId])

  const fetchCourseDetails = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/courses/${courseId}`)
      if (res.ok) {
        const data = await res.json()
        setCourseTitle(data.course?.title || 'Live Session')
        setIsInstructor(data.course?.instructorId === session?.user?.id)
      }
    } catch (error) {
      console.error('Failed to fetch course:', error)
    }
    setLoading(false)
  }

  const startBroadcast = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1920, height: 1080 },
        audio: true
      })

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }

      setIsStreaming(true)
      
      await fetch(`/api/courses/${courseId}/live/start`, {
        method: 'POST'
      })
    } catch (error) {
      console.error('Failed to start broadcast:', error)
      alert('Could not access camera/microphone')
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
    
    await fetch(`/api/courses/${courseId}/live/stop`, {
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
          videoRef.current.srcObject = streamRef.current
          
          screenTrack.onended = () => {
            setIsScreenSharing(false)
          }
        }

        setIsScreenSharing(true)
      } catch (error) {
        console.error('Failed to share screen:', error)
      }
    } else {
      try {
        const cameraStream = await navigator.mediaDevices.getUserMedia({
          video: true
        })
        
        const cameraTrack = cameraStream.getVideoTracks()[0]
        
        if (streamRef.current && videoRef.current) {
          const sender = streamRef.current.getVideoTracks()[0]
          streamRef.current.removeTrack(sender)
          streamRef.current.addTrack(cameraTrack)
          videoRef.current.srcObject = streamRef.current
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
    router.push(`/courses/${courseId}`)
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
              <BookOpen className="w-5 h-5 text-blue-400" />
              {isStreaming && (
                <span className="flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              )}
              <h1 className="text-lg font-semibold text-white">{courseTitle}</h1>
            </div>
            {isStreaming && (
              <div className="flex items-center space-x-2 text-gray-300">
                <Users className="w-4 h-4" />
                <span className="text-sm">{liveViewerCount} students watching</span>
                {socketConnected && (
                  <span className="ml-2 h-2 w-2 rounded-full bg-green-500" title="Live connected" />
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => router.push(`/courses/${courseId}`)}
            className="text-gray-400 hover:text-white transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 flex flex-col bg-black">
          <div className="flex-1 flex items-center justify-center relative">
            {isStreaming || !isInstructor ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  muted={isInstructor}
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
                <BookOpen className="w-24 h-24 text-gray-600 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-white mb-2">
                  Start Live Session
                </h2>
                <p className="text-gray-400 mb-6">
                  Begin teaching your course live to enrolled students
                </p>
                <button
                  onClick={startBroadcast}
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  Go Live
                </button>
              </div>
            )}
          </div>

          {/* Controls */}
          {isInstructor && isStreaming && (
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
                  title="Share your screen"
                >
                  <MonitorUp className="w-5 h-5 text-white" />
                </button>

                <button
                  onClick={() => setShowEndStreamModal(true)}
                  className="p-4 rounded-full bg-red-600 hover:bg-red-700 transition ml-4"
                  title="End session"
                >
                  <PhoneOff className="w-5 h-5 text-white" />
                </button>
              </div>
              
              {/* Recording Controls */}
              <div className="mt-4 flex justify-center">
                <RecordingControls
                  stream={streamRef.current}
                  streamId={`course-${courseId}`}
                  streamType="course"
                  streamTitle={`Course ${courseId} Live Session`}
                />
              </div>
            </div>
          )}
          
          {/* Analytics Dashboard - Only visible to instructor */}
          {isInstructor && isStreaming && (
            <div className="px-6 pb-6">
              <StreamAnalyticsDashboard 
                streamId={`course-${courseId}`}
                streamType="course"
              />
            </div>
          )}
        </div>

        {/* Chat Sidebar */}
        {showChat && (
          <div className="w-96 bg-gray-800 border-l border-gray-700 flex flex-col">
            <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-gray-400" />
                <h3 className="font-semibold text-white">Questions & Chat</h3>
              </div>
              <button
                onClick={() => setShowChat(false)}
                className="text-gray-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {liveMessages.length === 0 && (
                <div className="text-center text-gray-500 text-sm py-8">
                  No questions yet. Ask the instructor anything!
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

            <div className="p-4 border-t border-gray-700">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                  placeholder="Ask a question..."
                  className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={sendChatMessage}
                  disabled={!newMessage.trim()}
                  className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={showEndStreamModal}
        onClose={() => setShowEndStreamModal(false)}
        title="End live session?"
      >
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to end this live session?
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowEndStreamModal(false)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Continue Session
          </button>
          <button
            onClick={async () => {
              setShowEndStreamModal(false)
              await handleEndStream()
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            End Session
          </button>
        </div>
      </Modal>
    </div>
  )
}
