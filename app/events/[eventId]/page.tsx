'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { EventShareButton } from '../EventShareButton'
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Share2,
  ArrowLeft,
  CheckCircle2,
  Star,
  ExternalLink,
} from 'lucide-react'

interface Event {
  id: string
  title: string
  description: string | null
  eventType: string
  startTime: string
  endTime: string
  location: string | null
  virtualLink: string | null
  maxAttendees: number | null
  coverImage?: string | null
  organizer: {
    id: string
    name: string | null
    image: string | null
  }
  group?: {
    id: string
    name: string
  }
  attendees: Attendee[]
}

interface Attendee {
  id: string
  status: string
  user: {
    id: string
    name: string | null
    image: string | null
    profile: {
      headline: string | null
      photoUrl: string | null
    } | null
  }
}

export default function EventDetailsPage() {
  const params = useParams()
  const eventId = params?.eventId as string
  const { data: session } = useSession()
  const router = useRouter()
  const [event, setEvent] = useState<Event | null>(null)
  const [userRSVP, setUserRSVP] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (eventId) {
      fetchEventDetails()
      if (session) {
        fetchUserRSVP()
      }
    }
  }, [eventId, session])

  const fetchEventDetails = async () => {
    try {
      const response = await fetch(`/api/events/${eventId}`, { cache: 'no-store' })
      if (response.ok) {
        const data = await response.json()
        setEvent(data)
      } else {
        router.push('/events')
      }
    } catch (error) {
      console.error('Failed to fetch event:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserRSVP = async () => {
    try {
      const response = await fetch(`/api/events/${eventId}/rsvp`)
      if (response.ok) {
        const data = await response.json()
        setUserRSVP(data.status)
      }
    } catch (error) {
      console.error('Failed to fetch RSVP:', error)
    }
  }

  const handleRSVP = async (status: string) => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    try {
      const response = await fetch(`/api/events/${eventId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (response.ok) {
        setUserRSVP(status)
        await fetchEventDetails()
      }
    } catch (error) {
      console.error('Failed to RSVP:', error)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return dateString
    }
  }

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    } catch {
      return dateString
    }
  }

  const getEventTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      virtual: 'bg-blue-50 text-blue-700 border border-blue-200',
      'in-person': 'bg-purple-50 text-purple-700 border border-purple-200',
      hybrid: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    }
    return colors[type.toLowerCase()] || 'bg-gray-100 text-gray-700 border border-gray-200'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        <Header />
        <div className="max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col items-center justify-center h-80 bg-white rounded-xl border border-gray-200">
            <div className="animate-spin rounded-full h-10 w-10 border-3 border-[#0a66c2] border-r-transparent" />
            <p className="mt-4 text-sm font-medium text-gray-500">Loading event details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!event) {
    return null
  }

  const goingAttendees = event.attendees.filter((attendee) => attendee.status === 'going')
  const goingCount = goingAttendees.length
  const interestedCount = event.attendees.filter((attendee) => attendee.status === 'interested').length
  const spotsAvailable = event.maxAttendees == null ? null : Math.max(0, event.maxAttendees - goingCount)

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />

      <main className="mx-auto max-w-3xl px-4 py-5 sm:px-6 lg:px-8">
        {/* Back Link */}
        <div className="mb-4">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-[#0a66c2] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Events</span>
          </Link>
        </div>

        <div className="min-w-0 space-y-4">
          {/* Event Header Card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="flex items-center gap-4 border-b border-slate-100 bg-gradient-to-br from-blue-50/70 via-white to-white p-4 sm:gap-5 sm:p-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white p-2 sm:h-28 sm:w-28">
                {event.coverImage ? (
                  <img src={event.coverImage} alt="" className="h-full w-full object-contain" />
                ) : (
                  <Calendar className="h-8 w-8 text-[#0a66c2]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                {/* Event Type Badge */}
                <div className="mb-1.5 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${getEventTypeColor(
                      event.eventType
                    )}`}
                  >
                    {event.eventType.toLowerCase() === 'virtual' && <Video className="h-3.5 w-3.5" />}
                    <span className="capitalize">{event.eventType}</span>
                  </span>
                </div>

                {/* Event Title */}
                <h1 className="mb-2 break-words text-xl font-bold leading-tight tracking-tight text-gray-900 sm:text-2xl">
                  {event.title}
                </h1>

                {/* Organizer Info */}
                <div className="flex items-center gap-2">
                  {event.organizer.image ? (
                    <img
                      src={event.organizer.image}
                      alt={event.organizer.name || 'Organizer'}
                      className="h-8 w-8 shrink-0 rounded-full border border-gray-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-100 text-sm font-bold text-blue-700">
                      {event.organizer.name?.charAt(0) || 'O'}
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Organized by</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {event.organizer.name || 'Event Organizer'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {/* Event Information Rows */}
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {/* Date and Time */}
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-lg bg-blue-50 text-[#0a66c2] flex items-center justify-center shrink-0">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-900">
                      {formatDate(event.startTime)}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                      {formatTime(event.startTime)} - {formatTime(event.endTime)}
                    </p>
                  </div>
                </div>

                {/* Location (In-Person) */}
                {event.location && event.eventType.toLowerCase() !== 'virtual' && (
                  <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-900">In-Person Location</p>
                      <p className="text-xs sm:text-sm text-gray-600 mt-0.5">{event.location}</p>
                    </div>
                  </div>
                )}

                {/* Virtual Link */}
                {event.virtualLink && event.eventType.toLowerCase() !== 'in-person' && (
                  <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-lg bg-blue-50 text-[#0a66c2] flex items-center justify-center shrink-0">
                      <Video className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-900">Virtual Event</p>
                      {userRSVP === 'going' ? (
                        <a
                          href={event.virtualLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs sm:text-sm text-[#0a66c2] font-semibold hover:underline inline-flex items-center gap-1 mt-0.5"
                        >
                          <span>Join meeting</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Meeting link becomes available once you RSVP as attending.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {event.group && (
                  <div className="text-sm">
                    <span className="block text-xs text-gray-600">Hosted by Group</span>
                    <Link href={`/groups/${event.group.id}`} className="font-semibold text-[#0a66c2] hover:underline">
                      {event.group.name}
                    </Link>
                  </div>
                )}
              </div>

              <dl className="mb-4 grid grid-cols-3 divide-x divide-slate-200 rounded-lg bg-slate-50 py-2.5 text-center">
                <div className="px-1">
                  <dt className="text-xs text-slate-600">Attending</dt>
                  <dd className="font-bold tabular-nums text-gray-900">{goingCount}</dd>
                </div>
                <div className="px-1">
                  <dt className="text-xs text-slate-600">Interested</dt>
                  <dd className="font-bold tabular-nums text-gray-900">{interestedCount}</dd>
                </div>
                <div className="px-1">
                  <dt className="text-xs text-slate-600">Spots Available</dt>
                  <dd className="font-bold tabular-nums text-gray-900">{spotsAvailable ?? 'Unlimited'}</dd>
                </div>
              </dl>

              {/* RSVP and Action Buttons */}
              {session && (
                <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-gray-100">
                  {/* Attend Button */}
                  <button
                    type="button"
                    onClick={() => handleRSVP('going')}
                    className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all cursor-pointer ${
                      userRSVP === 'going'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                        : 'bg-[#0a66c2] hover:bg-[#004182] text-white shadow-xs'
                    }`}
                  >
                    {userRSVP === 'going' ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>Attending</span>
                      </>
                    ) : (
                      <span>Attend</span>
                    )}
                  </button>

                  {/* Interested Button */}
                  <button
                    type="button"
                    onClick={() => handleRSVP('interested')}
                    className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all cursor-pointer ${
                      userRSVP === 'interested'
                        ? 'bg-amber-50 text-amber-700 border border-amber-300 hover:bg-amber-100'
                        : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        userRSVP === 'interested'
                          ? 'fill-amber-500 text-amber-500'
                          : 'text-gray-500'
                      }`}
                    />
                    <span>Interested</span>
                  </button>

                  {/* Share Button */}
                  <EventShareButton
                    eventId={event.id}
                    title={event.title}
                    className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 font-semibold text-sm transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <Share2 className="h-4 w-4 text-gray-600" />
                    <span className="text-xs">Share</span>
                  </EventShareButton>
                </div>
              )}
            </div>
          </div>

          {/* About This Event Card */}
          {event.description && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-7 shadow-xs">
              <h2 className="text-lg font-bold text-gray-900 mb-3">About this event</h2>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                {event.description}
              </p>
            </div>
          )}

          {/* Attendees Card */}
          {goingCount > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">
                  Attendees ({goingCount})
                </h2>
                {spotsAvailable !== null && (
                  <span className="text-xs font-medium text-gray-500">
                    {spotsAvailable} spots remaining
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {goingAttendees.slice(0, 10).map((attendee) => {
                  const photoUrl = attendee.user.profile?.photoUrl || attendee.user.image
                  return (
                    <div
                      key={attendee.id}
                      className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition border border-transparent hover:border-gray-200"
                    >
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt={attendee.user.name || 'User'}
                          className="h-10 w-10 rounded-full object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
                          {attendee.user.name?.charAt(0) || 'U'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-gray-900 truncate">
                          {attendee.user.name}
                        </p>
                        {attendee.user.profile?.headline && (
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            {attendee.user.profile.headline}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {goingCount > 10 && (
                <p className="text-xs text-gray-500 mt-4 pt-3 border-t border-gray-100 text-center font-medium">
                  And {goingCount - 10} more attendees
                </p>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
