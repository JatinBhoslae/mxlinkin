'use client'

import { useState, useRef, useEffect } from 'react'
import { Mic, Send, Play, Pause, Download, Loader } from 'lucide-react'

interface VoiceMessage {
  id: string
  audioUrl: string
  duration: number
  waveform?: number[]
  transcription?: string | null
  sender: {
    id: string
    name: string
    image?: string
  }
  createdAt: string
}

export function VoiceMessageUI({ conversationId }: { conversationId: string }) {
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [voiceMessages, setVoiceMessages] = useState<VoiceMessage[]>([])
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [transcribing, setTranscribing] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Generate waveform data
  const generateWaveform = (): number[] => {
    if (!analyserRef.current) return []
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(dataArray)
    return Array.from(dataArray).slice(0, 60).map((v) => v / 255)
  }

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      // Setup audio context for waveform
      const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext
      audioContextRef.current = new AudioContext()
      if (audioContextRef.current) {
        analyserRef.current = audioContextRef.current.createAnalyser()
        const source = audioContextRef.current.createMediaStreamSource(stream)
        source.connect(analyserRef.current)
      }

      // Setup media recorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType })
      const chunks: Blob[] = []

      mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data)
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType })
        setAudioBlob(blob)
        setAudioUrl(URL.createObjectURL(blob))
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)
      setRecordingTime(0)

      // Timer
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => {
          if (t >= 300) {
            stopRecording() // Max 5 minutes
            return t
          }
          return t + 1
        })
      }, 1000)
    } catch (err) {
      alert('Microphone access denied')
    }
  }

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
    if (timerRef.current) clearInterval(timerRef.current)
    setIsRecording(false)
  }

  // Upload voice message
  const uploadVoiceMessage = async () => {
    if (!audioBlob || !audioUrl) return

    try {
      setIsUploading(true)

      // In a real app, upload to cloud storage first
      // For now, use the local blob URL
      const response = await fetch('/api/messaging/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          audioUrl, // Would be cloud URL in production
          duration: recordingTime,
          waveform: generateWaveform(),
        }),
      })

      if (!response.ok) throw new Error('Failed to send voice message')

      // Reset
      setAudioBlob(null)
      setAudioUrl(null)
      setRecordingTime(0)

      // Reload messages
      await loadVoiceMessages()
    } catch (err) {
      alert('Failed to send voice message')
    } finally {
      setIsUploading(false)
    }
  }

  // Load voice messages
  const loadVoiceMessages = async () => {
    // TODO: Implement loading voice messages from API
  }

  // Request transcription
  const requestTranscription = async (messageId: string) => {
    try {
      setTranscribing(messageId)
      const response = await fetch('/api/messaging/voice', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId }),
      })

      if (!response.ok) throw new Error('Failed to transcribe')

      const data = await response.json()
      // Update message with transcription
      setVoiceMessages((msgs) =>
        msgs.map((m) =>
          m.id === messageId
            ? { ...m, transcription: data.message?.voice?.transcription }
            : m
        )
      )
    } catch (err) {
      alert('Failed to transcribe voice message')
    } finally {
      setTranscribing(null)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-4">
      {/* Recording UI */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-3 rounded-full transition-colors ${
              isRecording
                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
            }`}
          >
            <Mic className="h-6 w-6" />
          </button>

          <div className="flex-1">
            {isRecording ? (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                <span className="font-semibold text-gray-900">Recording...</span>
                <span className="text-gray-600">{formatTime(recordingTime)}</span>
              </div>
            ) : audioUrl ? (
              <div>
                <p className="text-sm font-semibold text-gray-900">Ready to send</p>
                <p className="text-xs text-gray-600">Duration: {formatTime(recordingTime)}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-600">Click to start recording</p>
            )}
          </div>

          {audioUrl && (
            <div className="flex gap-2">
              <button
                onClick={uploadVoiceMessage}
                disabled={isUploading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {isUploading ? (
                  <>
                    <Loader className="h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setAudioUrl(null)
                  setAudioBlob(null)
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Waveform preview */}
        {audioUrl && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
            <audio
              src={audioUrl}
              controls
              className="w-full"
              style={{
                height: '30px',
              }}
            />
          </div>
        )}
      </div>

      {/* Voice Messages List */}
      <div className="space-y-3">
        {voiceMessages.length === 0 ? (
          <div className="text-center py-8 text-gray-600">
            <p>No voice messages yet</p>
          </div>
        ) : (
          voiceMessages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3 mb-3">
                {msg.sender.image && (
                  <img
                    src={msg.sender.image}
                    alt={msg.sender.name}
                    className="h-8 w-8 rounded-full"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900">{msg.sender.name}</p>
                  <p className="text-xs text-gray-600">
                    {new Date(msg.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>

              {/* Audio Player */}
              <div className="mb-3 flex items-center gap-2 bg-gray-50 rounded-lg p-3">
                <button
                  onClick={() =>
                    setPlayingId(playingId === msg.id ? null : msg.id)
                  }
                  className="p-2 text-blue-600 hover:bg-gray-200 rounded transition-colors"
                >
                  {playingId === msg.id ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </button>
                <div className="flex-1">
                  <audio
                    src={msg.audioUrl}
                    controls
                    className="w-full"
                    style={{ height: '24px' }}
                    onPlay={() => setPlayingId(msg.id)}
                    onPause={() => setPlayingId(null)}
                  />
                </div>
                <button className="p-2 text-gray-600 hover:bg-gray-200 rounded transition-colors">
                  <Download className="h-4 w-4" />
                </button>
              </div>

              {/* Transcription */}
              {msg.transcription ? (
                <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-3">
                  <p className="text-xs font-semibold text-blue-900 mb-1">Transcription</p>
                  <p className="text-sm text-gray-800">{msg.transcription}</p>
                </div>
              ) : (
                <button
                  onClick={() => requestTranscription(msg.id)}
                  disabled={transcribing === msg.id}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold mb-3 disabled:opacity-50"
                >
                  {transcribing === msg.id ? (
                    <span className="flex items-center gap-1">
                      <Loader className="h-3 w-3 animate-spin" />
                      Transcribing...
                    </span>
                  ) : (
                    'Get Transcription'
                  )}
                </button>
              )}

              {/* Duration */}
              <p className="text-xs text-gray-600">
                Duration: {formatTime(msg.duration)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
