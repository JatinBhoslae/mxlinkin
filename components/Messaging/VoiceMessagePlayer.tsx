'use client'

import { useState, useRef, useEffect, useMemo } from 'react'

interface VoiceMessagePlayerProps {
  audioUrl: string
  duration: number
  isOwnMessage: boolean
  senderName?: string
  timestamp?: string
}

const formatTime = (seconds: number): string => {
  if (!seconds || seconds === 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function VoiceMessagePlayer({
  audioUrl,
  duration,
  isOwnMessage,
  senderName,
  timestamp,
}: VoiceMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const updateProgress = () => setCurrentTime(audio.currentTime)
    const handleEnded = () => setIsPlaying(false)

    audio.addEventListener('timeupdate', updateProgress)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('timeupdate', updateProgress)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [])

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio) return

    try {
      if (isPlaying) {
        audio.pause()
        setIsPlaying(false)
      } else {
        await audio.play()
        setIsPlaying(true)
      }
    } catch (error) {
      console.error('Playback error:', error)
    }
  }

  const cyclePlaybackRate = () => {
    const rates = [1, 1.5, 2]
    const currentIndex = rates.indexOf(playbackRate)
    const nextIndex = (currentIndex + 1) % rates.length
    const nextRate = rates[nextIndex]
    setPlaybackRate(nextRate)
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate
    }
  }

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = progressRef.current?.getBoundingClientRect()
    if (!rect || !audioRef.current) return
    const percent = (e.clientX - rect.left) / rect.width
    audioRef.current.currentTime = percent * duration
  }

  const formattedCurrentTime = useMemo(() => formatTime(currentTime), [currentTime])
  const formattedDuration = useMemo(() => formatTime(duration), [duration])

  const progress = useMemo(() => {
    return duration > 0 ? (currentTime / duration) * 100 : 0
  }, [currentTime, duration])

  return (
    <div className="flex items-end gap-3" role="region" aria-label="Voice message">
      <audio
        ref={audioRef}
        src={audioUrl}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            audioRef.current.playbackRate = playbackRate
          }
        }}
      />

      <button
        onClick={togglePlayback}
        className={`flex-shrink-0 p-2 rounded-full transition-colors ${
          isOwnMessage
            ? 'bg-white text-blue-600 hover:bg-gray-100'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
        aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
        aria-pressed={isPlaying}
      >
        {isPlaying ? (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M5.75 1.5A.75.75 0 005 2.25v15.5a.75.75 0 001.5 0V2.25A.75.75 0 005.75 1.5zm8.5 0a.75.75 0 00-.75.75v15.5a.75.75 0 001.5 0V2.25a.75.75 0 00-.75-.75z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
          </svg>
        )}
      </button>

      <div className={`flex-1 min-w-0 rounded-lg p-3 ${isOwnMessage ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-900'}`}>
        {/* Progress Bar */}
        <div
          ref={progressRef}
          onClick={handleProgressClick}
          className="w-full h-1.5 bg-gray-300 bg-opacity-30 rounded-full cursor-pointer mb-2"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`h-full rounded-full transition-all ${
              isOwnMessage ? 'bg-white' : 'bg-blue-600'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Time & Playback Rate */}
        <div className="flex items-center justify-between text-xs">
          <span aria-label={`Current time: ${formattedCurrentTime} of ${formattedDuration}`}>
            {formattedCurrentTime} / {formattedDuration}
          </span>
          <button
            onClick={cyclePlaybackRate}
            className={`px-2 py-0.5 rounded font-medium transition-colors ${
              isOwnMessage
                ? 'bg-blue-500 hover:bg-blue-400'
                : 'bg-gray-300 hover:bg-gray-400 text-gray-900'
            }`}
            aria-label={`Playback speed: ${playbackRate}x`}
          >
            {playbackRate}x
          </button>
        </div>
      </div>

      {/* Sender & Timestamp */}
      {!isOwnMessage && (
        <div className="mt-2 pt-2 border-t border-gray-200 flex items-center justify-between text-xs opacity-75">
          <span>{senderName}</span>
          <span>{timestamp}</span>
        </div>
      )}
      {isOwnMessage && (
        <div className="mt-2 text-xs text-right opacity-75">
          {timestamp}
        </div>
      )}
    </div>
  )
}
