'use client'

import { useState, useRef, useEffect } from 'react'
import { StreamRecorder, RecordingState, uploadRecording } from '@/lib/stream-recorder'
import { Circle, Square, Download, Upload, Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface RecordingControlsProps {
  stream: MediaStream | null
  streamId: string
  streamType: 'event' | 'course'
  streamTitle?: string
  onRecordingStateChange?: (state: RecordingState) => void
}

export function RecordingControls({
  stream,
  streamId,
  streamType,
  streamTitle,
  onRecordingStateChange,
}: RecordingControlsProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>('inactive')
  const [duration, setDuration] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const recorderRef = useRef<StreamRecorder | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const startTimeRef = useRef<number>(0)

  // Update parent component when state changes
  useEffect(() => {
    onRecordingStateChange?.(recordingState)
  }, [recordingState, onRecordingStateChange])

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        recorderRef.current.destroy()
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  const startRecording = () => {
    if (!stream) {
      alert('No stream available to record')
      return
    }

    try {
      recorderRef.current = new StreamRecorder(stream)
      recorderRef.current.start()
      setRecordingState('recording')
      startTimeRef.current = Date.now()

      // Update duration every second
      intervalRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000))
      }, 1000)
    } catch (error) {
      console.error('Failed to start recording:', error)
      alert('Failed to start recording. Check browser compatibility.')
    }
  }

  const stopRecording = async () => {
    if (!recorderRef.current) return

    try {
      await recorderRef.current.stop()
      setRecordingState('inactive')
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    } catch (error) {
      console.error('Failed to stop recording:', error)
    }
  }

  const pauseRecording = () => {
    if (!recorderRef.current) return
    recorderRef.current.pause()
    setRecordingState('paused')
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
  }

  const resumeRecording = () => {
    if (!recorderRef.current) return
    recorderRef.current.resume()
    setRecordingState('recording')

    // Resume duration counter
    const pausedDuration = duration
    startTimeRef.current = Date.now() - (pausedDuration * 1000)
    
    intervalRef.current = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000))
    }, 1000)
  }

  const downloadRecording = () => {
    if (!recorderRef.current) {
      alert('No recording available')
      return
    }

    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `${streamType}-${streamId}-${timestamp}.webm`
    recorderRef.current.downloadRecording(filename)
  }

  const uploadRecordingToServer = async () => {
    if (!recorderRef.current) {
      alert('No recording available')
      return
    }

    const blob = recorderRef.current.getBlob()
    if (!blob) {
      alert('No recording data available')
      return
    }

    setIsUploading(true)

    try {
      const result = await uploadRecording(blob, {
        streamId,
        streamType,
        title: streamTitle,
        duration,
      })

      if (result.success) {
        alert('Recording uploaded successfully!')
      } else {
        alert(`Upload failed: ${result.error}`)
      }
    } catch (error) {
      console.error('Upload error:', error)
      alert('Failed to upload recording')
    } finally {
      setIsUploading(false)
    }
  }

  const formatDuration = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="flex items-center gap-2 bg-gray-900/90 backdrop-blur-sm px-4 py-3 rounded-lg">
      {/* Start/Stop Recording */}
      {recordingState === 'inactive' ? (
        <Button
          onClick={startRecording}
          disabled={!stream}
          size="sm"
          variant="danger"
          className="gap-2"
          title="Start recording stream"
        >
          <Circle className="w-4 h-4 fill-current" />
          Record
        </Button>
      ) : (
        <Button
          onClick={stopRecording}
          size="sm"
          variant="danger"
          className="gap-2"
          title="Stop recording"
        >
          <Square className="w-4 h-4" />
          Stop
        </Button>
      )}

      {/* Pause/Resume */}
      {recordingState === 'recording' && (
        <Button onClick={pauseRecording} size="sm" variant="outline" title="Pause recording">
          <Pause className="w-4 h-4" />
        </Button>
      )}

      {recordingState === 'paused' && (
        <Button onClick={resumeRecording} size="sm" variant="outline" title="Resume recording">
          <Play className="w-4 h-4" />
        </Button>
      )}

      {/* Duration indicator */}
      {recordingState !== 'inactive' && (
        <div className="flex items-center gap-2 px-3 py-1 bg-red-600 rounded text-white text-sm font-mono">
          <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
          {formatDuration(duration)}
        </div>
      )}

      {/* Download button */}
      {recordingState === 'inactive' && recorderRef.current?.getBlob() && (
        <Button
          onClick={downloadRecording}
          size="sm"
          variant="outline"
          className="gap-2"
          title="Download recording to device"
        >
          <Download className="w-4 h-4" />
          Download
        </Button>
      )}

      {/* Upload button */}
      {recordingState === 'inactive' && recorderRef.current?.getBlob() && (
        <Button
          onClick={uploadRecordingToServer}
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={isUploading}
          title="Upload to server"
        >
          <Upload className="w-4 h-4" />
          {isUploading ? 'Uploading...' : 'Upload'}
        </Button>
      )}
    </div>
  )
}
