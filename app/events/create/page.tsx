'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { ArrowLeft, Calendar, MapPin, Video, Users, Clock } from 'lucide-react'

export default function CreateEventPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const isSubmitting = useRef(false)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState('')
  const [coverError, setCoverError] = useState('')
  const uploadedCover = useRef<{ file: File; url: string } | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventType: 'virtual' as 'virtual' | 'in-person' | 'hybrid',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    location: '',
    virtualLink: '',
    maxAttendees: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session) {
      router.push('/auth/signin')
      return
    }

    if (!formData.title || !formData.startDate || !formData.startTime) {
      alert('Please fill in all required fields')
      return
    }

    // Guard against duplicate rapid submissions
    if (loading || isSubmitting.current) {
      return
    }
    isSubmitting.current = true
    setLoading(true)

    try {
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`)
      const endDateTime = formData.endDate && formData.endTime
        ? new Date(`${formData.endDate}T${formData.endTime}`)
        : new Date(startDateTime.getTime() + 60 * 60 * 1000) // Default 1 hour duration

      if (coverFile && uploadedCover.current?.file !== coverFile) {
        const uploadBody = new FormData()
        uploadBody.append('file', coverFile)
        const uploadResponse = await fetch('/api/upload', { method: 'POST', body: uploadBody })
        const result = await uploadResponse.json()
        if (!uploadResponse.ok || typeof result.url !== 'string') {
          throw new Error(result.error || 'Failed to upload event cover image')
        }
        uploadedCover.current = { file: coverFile, url: result.url }
      }

      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title.trim(),
          description: formData.description,
          coverImage: coverFile ? uploadedCover.current?.url : undefined,
          eventType: formData.eventType,
          startDate: startDateTime.toISOString(),
          endDate: endDateTime.toISOString(),
          location: formData.eventType !== 'virtual' ? formData.location : null,
          isVirtual: formData.eventType === 'virtual' || formData.eventType === 'hybrid',
          virtualLink: formData.eventType !== 'in-person' ? formData.virtualLink : null,
          maxAttendees: formData.maxAttendees ? parseInt(formData.maxAttendees) : null
        })
      })

      if (response.ok) {
        const data = await response.json()
        router.push(`/events/${data.id}`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create event')
        isSubmitting.current = false
        setLoading(false)
      }

    } catch (error) {
      console.error('Failed to create event:', error)
      alert(error instanceof Error ? error.message : 'Failed to create event')
      isSubmitting.current = false
      setLoading(false)
    }
  }

  useEffect(() => {
    if (coverPreview) return () => URL.revokeObjectURL(coverPreview)
  }, [coverPreview])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/auth/signin')
    }
  }, [status, router])

  if (status === 'loading' || status === 'unauthenticated') {
    return null
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />

      <div className="max-w-[800px] mx-auto px-6 py-6">
        {/* Back Button */}
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        {/* Form */}
        <div className="bg-white rounded border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-semibold text-gray-900">Create an Event</h1>
            <p className="text-sm text-gray-600 mt-1">
              Bring your professional network together
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Event Title */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Event Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter event title"
                required
                className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Tell attendees what to expect"
                rows={5}
                className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent resize-none"
              />
            </div>

            <div>
              <label htmlFor="event-cover" className="block text-xs font-semibold text-gray-700 mb-2">
                Cover image (optional)
              </label>
              <input
                id="event-cover"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                disabled={loading}
                aria-describedby="event-cover-help"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (!file) return
                  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type) ||
                      file.size > 10 * 1024 * 1024 || file.size === 0) {
                    setCoverError('Choose a JPG, PNG, GIF, or WebP image up to 10 MB.')
                    return
                  }
                  setCoverError('')
                  setCoverFile(file)
                  setCoverPreview(URL.createObjectURL(file))
                }}
                className="block w-full rounded border border-gray-300 bg-white p-2 text-sm text-gray-700"
              />
              <p id="event-cover-help" className="mt-2 text-xs text-gray-600">
                JPG, PNG, GIF, or WebP up to 10 MB.
              </p>
              {coverError && <p role="alert" className="mt-2 text-sm text-red-700">{coverError}</p>}
              {coverPreview && (
                <div className="mt-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverPreview} alt="Event cover preview" className="max-h-52 w-full rounded object-contain" />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setCoverFile(null)
                      setCoverPreview('')
                      setCoverError('')
                    }}
                    className="mt-2 text-sm font-semibold text-[#0a66c2]"
                  >
                    Remove image
                  </button>
                </div>
              )}
            </div>

            {/* Event Type */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Event Type *
              </label>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { value: 'virtual', icon: Video, label: 'Virtual' },
                  { value: 'in-person', icon: MapPin, label: 'In-Person' },
                  { value: 'hybrid', icon: Users, label: 'Hybrid' }
                ].map(({ value, icon: Icon, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFormData({ ...formData, eventType: value as any })}
                    className={`flex flex-col items-center gap-2 p-4 rounded border-2 transition-colors ${
                      formData.eventType === value
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className={`h-6 w-6 ${
                      formData.eventType === value
                        ? 'text-blue-600'
                        : 'text-gray-600'
                    }`} />
                    <span className={`text-sm font-medium ${
                      formData.eventType === value
                        ? 'text-blue-600'
                        : 'text-gray-700'
                    }`}>
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Start Date *
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Start Time *
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  End Date
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  End Time
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
              </div>
            </div>

            {/* Location (for in-person/hybrid) */}
            {formData.eventType !== 'virtual' && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  Location {formData.eventType === 'in-person' && '*'}
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Enter venue address"
                  required={formData.eventType === 'in-person'}
                  className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
              </div>
            )}

            {/* Virtual Link (for virtual/hybrid) */}
            {formData.eventType !== 'in-person' && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <Video className="h-3 w-3" />
                  Meeting Link
                </label>
                <input
                  type="url"
                  name="virtualLink"
                  value={formData.virtualLink}
                  onChange={handleChange}
                  placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                  className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
              </div>
            )}

            {/* Max Attendees */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                <Users className="h-3 w-3" />
                Maximum Attendees (Optional)
              </label>
              <input
                type="number"
                name="maxAttendees"
                value={formData.maxAttendees}
                onChange={handleChange}
                placeholder="Leave blank for unlimited"
                min="1"
                className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-2 focus:ring-blue-200 focus:border-transparent"
              />
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-blue-700 text-white rounded-full hover:bg-blue-800 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating...' : 'Create Event'}
              </button>
              <Link
                href="/events"
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 font-semibold text-sm text-center"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
