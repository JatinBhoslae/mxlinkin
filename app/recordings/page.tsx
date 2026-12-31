'use client'
/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Play, Download, Calendar, Clock, User, Film, X } from 'lucide-react'

interface Recording {
  id: string
  streamId: string
  streamType: string
  title: string
  url: string
  duration: number | null
  fileSize: number
  mimeType: string
  createdAt: string
  uploader: {
    id: string
    name: string | null
    image: string | null
  }
}

export default function RecordingsPage() {
  const { data: session } = useSession()
  const [recordings, setRecordings] = useState<Recording[]>([])
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<'all' | 'broadcast' | 'event' | 'course'>('all')

  useEffect(() => {
    fetchRecordings()
  }, [filterType])

  const fetchRecordings = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterType !== 'all') {
        params.set('streamType', filterType)
      }

      const response = await fetch(`/api/recordings?${params}`, { cache: 'no-store' })
      if (response.ok) {
        const data = await response.json()
        setRecordings(data.recordings || [])
      }
    } catch (error) {
      console.error('Failed to fetch recordings:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDuration = (seconds: number | null): string => {
    if (!seconds) return 'Unknown'

    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hrs > 0) {
      return `${hrs}h ${mins}m ${secs}s`
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`
    }
    return `${secs}s`
  }

  const formatFileSize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024)
    if (mb >= 1000) {
      return `${(mb / 1024).toFixed(2)} GB`
    }
    return `${mb.toFixed(2)} MB`
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 w-full">
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 mb-3">
            <User className="h-6 w-6" />
          </div>
          <p className="text-base font-semibold text-gray-900">Please sign in to view recordings</p>
          <p className="mt-1 text-sm text-gray-500">You must be signed in to access your stream recordings.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 w-full space-y-6">
      {/* Header Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 shrink-0">
              <Film className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Stream Recordings</h1>
              <p className="mt-0.5 text-sm text-gray-500">
                Review and download your live stream recordings.
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:shrink-0 max-w-full">
            {(
              [
                { id: 'all', label: 'All Recordings' },
                { id: 'broadcast', label: 'Live Streams' },
                { id: 'event', label: 'Events' },
                { id: 'course', label: 'Courses' },
              ] as const
            ).map((option) => {
              const isActive = filterType === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilterType(option.id)}
                  className={`inline-flex h-9 items-center justify-center rounded-lg border px-3.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors shadow-xs ${
                    isActive
                      ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Video Player Modal */}
      {selectedRecording && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Film className="h-5 w-5 text-rose-600" />
                <h2 className="text-lg font-bold text-gray-900 truncate">{selectedRecording.title}</h2>
              </div>
              <button
                onClick={() => setSelectedRecording(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                <video
                  controls
                  autoPlay
                  className="h-full w-full object-contain"
                  src={selectedRecording.url}
                >
                  Your browser does not support video playback.
                </video>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs sm:text-sm text-gray-600">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1 font-medium text-gray-700">
                    <Clock className="h-4 w-4 text-gray-400" />
                    {formatDuration(selectedRecording.duration)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    {formatDate(selectedRecording.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="h-4 w-4 text-gray-400" />
                    {selectedRecording.uploader?.name || 'Unknown'}
                  </span>
                </div>

                <a
                  href={selectedRecording.url}
                  download
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-700 transition self-start sm:self-auto"
                >
                  <Download className="h-4 w-4" />
                  Download
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-xs">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-rose-600 border-r-transparent align-[-0.125em]" />
          <p className="mt-3 text-sm text-gray-500">Loading recordings...</p>
        </div>
      ) : recordings.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 mb-3">
            <Film className="h-6 w-6" />
          </div>
          <p className="text-base font-semibold text-gray-900">No recordings found</p>
          <p className="mt-1 text-sm text-gray-500">Record a stream to see it here</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {recordings.map((recording) => (
            <div
              key={recording.id}
              className="group flex flex-col justify-between overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs transition hover:border-blue-300 hover:shadow-sm cursor-pointer"
              onClick={() => setSelectedRecording(recording)}
            >
              <div>
                <div className="relative aspect-video bg-gray-900 flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/60 transition z-10">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-md transition group-hover:scale-110">
                      <Play className="h-5 w-5 ml-0.5 fill-current" />
                    </div>
                  </div>
                  <video
                    src={recording.url}
                    className="h-full w-full object-cover"
                    preload="metadata"
                  />
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-sm text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                    {recording.title}
                  </h3>

                  <div className="mt-2.5 space-y-1.5 text-xs text-gray-500">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 font-medium text-gray-700">
                        <Clock className="h-3 w-3 text-gray-400" />
                        {formatDuration(recording.duration)}
                      </span>
                      <span className="capitalize px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-medium">
                        {recording.streamType === 'broadcast' ? 'Live Stream' : recording.streamType}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      {formatDate(recording.createdAt)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 px-4 py-2.5 bg-gray-50/50 flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1 truncate">
                  <User className="h-3 w-3 text-gray-400 shrink-0" />
                  <span className="truncate">{recording.uploader?.name || 'Unknown'}</span>
                </span>
                <span className="shrink-0 font-medium text-gray-600">
                  {formatFileSize(recording.fileSize)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
