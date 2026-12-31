'use client'
/* eslint-disable @next/next/no-img-element */

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { EventShareButton } from './EventShareButton'
import { EventsSidebar } from '@/components/EventsSidebar'
import { Footer } from '@/components/Footer'
import {
  Calendar,
  MapPin,
  Users,
  Video,
  Search,
  Plus,
  Share2,
  ArrowRight,
  ChevronDown,
} from 'lucide-react'

interface EventOrganizer {
  id: string
  name: string | null
  image: string | null
}

interface EventCount {
  attendees: number
}

interface Event {
  id: string
  title: string
  description: string | null
  eventType: string
  startTime: string
  endTime: string
  location: string | null
  virtualLink: string | null
  coverImage?: string | null
  maxAttendees: number | null
  organizer: EventOrganizer
  _count: EventCount
}

export default function EventsPage() {
  const { data: session } = useSession()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'discover' | 'myevents' | 'past'>('discover')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [visibleCount, setVisibleCount] = useState(6)

  // Fetch events based on active tab
  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      let endpoint = '/api/events/discover'
      if (activeTab === 'myevents') {
        endpoint = '/api/events/me'
      } else if (activeTab === 'past') {
        endpoint = '/api/events?past=true'
      }

      const response = await fetch(endpoint)
      if (response.ok) {
        const data = await response.json()

        let rawList: unknown[] = []
        if (Array.isArray(data)) {
          rawList = data
        } else if (data && typeof data === 'object') {
          const dataObj = data as Record<string, unknown>
          if (Array.isArray(dataObj.events)) {
            rawList = dataObj.events
          } else if (Array.isArray(dataObj.recommendations)) {
            rawList = dataObj.recommendations.map((item: unknown) => {
              if (item && typeof item === 'object' && 'event' in item) {
                return (item as { event: unknown }).event
              }
              return item
            })
          }
        }

        const seenIds = new Set<string>()
        const seenSignatures = new Set<string>()

        const normalized: Event[] = rawList
          .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
          .filter((item) => {
            const id = String(item.id || '')
            if (!id || seenIds.has(id)) return false
            seenIds.add(id)

            // Deduplicate identical events (same organizer ID, title, and start time)
            const org = (item.organizer && typeof item.organizer === 'object' ? item.organizer : {}) as Record<string, unknown>
            const orgId = String(org.id || '')
            const title = String(item.title || '').trim().toLowerCase()
            const startTime = String(item.startTime || '')
            const signature = `${orgId}_${title}_${startTime}`
            if (signature && seenSignatures.has(signature)) {
              return false
            }
            seenSignatures.add(signature)

            return true
          })
          .map((item) => {
            const org = (item.organizer && typeof item.organizer === 'object' ? item.organizer : {}) as Record<string, unknown>
            const prof = (org.profile && typeof org.profile === 'object' ? org.profile : {}) as Record<string, unknown>
            const cnt = (item._count && typeof item._count === 'object' ? item._count : {}) as Record<string, unknown>

            return {
              id: String(item.id || ''),
              title: String(item.title || 'Untitled Event'),
              description: item.description ? String(item.description) : null,
              eventType: String(item.eventType || 'in-person'),
              startTime: String(item.startTime || new Date().toISOString()),
              endTime: String(item.endTime || item.startTime || new Date().toISOString()),
              location: item.location ? String(item.location) : null,
              virtualLink: item.virtualLink ? String(item.virtualLink) : null,
              coverImage: item.coverImage ? String(item.coverImage) : null,
              maxAttendees: typeof item.maxAttendees === 'number' ? item.maxAttendees : null,
              organizer: {
                id: String(org.id || ''),
                name: org.name ? String(org.name) : 'Organizer',
                image: org.image ? String(org.image) : prof.photoUrl ? String(prof.photoUrl) : null,
              },
              _count: {
                attendees: typeof cnt.attendees === 'number' ? cnt.attendees : 0,
              },
            }
          })

        setEvents(normalized)
      } else {
        setEvents([])
      }
    } catch (error) {
      console.error('Failed to fetch events:', error)
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    fetchEvents()
    setVisibleCount(6)
  }, [fetchEvents])

  // Format Event Date and Time in LinkedIn standard format
  const formatEventDateTime = (dateString: string) => {
    try {
      const d = new Date(dateString)
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    } catch {
      return dateString
    }
  }

  // Filtered Events
  const filteredEvents = useMemo(() => {
    const safeList = Array.isArray(events) ? events : []
    return safeList.filter((event) => {
      if (!event || !event.title) return false
      const matchesSearch =
        event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (event.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (event.organizer.name || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesType = filterType === 'all' || event.eventType.toLowerCase() === filterType.toLowerCase()
      return matchesSearch && matchesType
    })
  }, [events, searchTerm, filterType])

  // Top 3 events for the Exclusive for Premium section
  const premiumPreviewEvents = useMemo(() => {
    if (events.length === 0) return []
    // Prefer virtual or hybrid events, take up to 3
    const virtuals = events.filter((e) => e.eventType.toLowerCase() === 'virtual' || e.eventType.toLowerCase() === 'hybrid')
    if (virtuals.length >= 3) return virtuals.slice(0, 3)
    return events.slice(0, 3)
  }, [events])

  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />

      <main className="grid w-full gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <EventsSidebar active="events" />
        <div className="min-w-0">
        {/* ============================================================== */}
        {/* 1. EVENTS HEADER CARD                                          */}
        {/* ============================================================== */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 mb-4 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Events
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Discover, attend, and host professional events with your network
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'myevents' ? 'discover' : 'myevents')}
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition border ${
                activeTab === 'myevents'
                  ? 'border-[#0A66C2] bg-blue-50 text-[#0A66C2]'
                  : 'border-[#0A66C2] text-[#0A66C2] hover:bg-blue-50'
              }`}
            >
              Manage events
            </button>

            <Link
              href="/events/create"
              className="rounded-full border border-[#0A66C2] bg-[#0A66C2] px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#004182] transition shadow-2xs flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Create an event</span>
            </Link>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 2. EXCLUSIVE FOR PREMIUM SECTION                               */}
        {/* ============================================================== */}
        {activeTab === 'discover' && premiumPreviewEvents.length > 0 && (
          <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 mb-4 shadow-2xs">
            <div className="flex items-center gap-2 mb-3">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                Exclusive for Premium
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {premiumPreviewEvents.map((evt, idx) => (
                <Link
                  key={`premium-${evt.id}-${idx}`}
                  href={`/events/${evt.id}`}
                  className="rounded-lg border border-gray-200 overflow-hidden bg-white hover:shadow-md transition flex flex-col group"
                >
                  {/* Thumbnail */}
                  <div className="h-32 w-full bg-gradient-to-r from-stone-900 via-neutral-800 to-stone-900 relative overflow-hidden flex-shrink-0">
                    {evt.coverImage ? (
                      <img
                        src={evt.coverImage}
                        alt={evt.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center p-3 text-white/90">
                        <Video className="h-8 w-8 text-amber-400" />
                      </div>
                    )}
                    <span className="absolute top-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-amber-300 uppercase tracking-wide">
                      LinkedIn Live
                    </span>
                  </div>

                  {/* Details */}
                  <div className="p-3.5 flex flex-col flex-1">
                    <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                      {formatEventDateTime(evt.startTime)}
                    </p>
                    <h3 className="font-bold text-sm text-gray-900 line-clamp-2 mt-1 group-hover:text-[#0A66C2] group-hover:underline">
                      {evt.title}
                    </h3>
                    <div className="mt-auto pt-2 flex items-center justify-between text-xs text-gray-500">
                      <span>{evt._count.attendees.toLocaleString()} attendees</span>
                      <span className="text-amber-700 font-medium text-[11px] bg-amber-50 px-1.5 py-0.5 rounded">
                        Premium
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Bottom Centered Link */}
            <div className="mt-4 pt-3 border-t border-gray-100 text-center">
              <button
                type="button"
                onClick={() => {
                  setFilterType('virtual')
                  window.scrollTo({ top: 350, behavior: 'smooth' })
                }}
                className="text-xs sm:text-sm font-semibold text-[#0A66C2] hover:underline inline-flex items-center gap-1"
              >
                <span>Unlock 50+ Premium events</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* 3. RECOMMENDED FOR YOU (LARGE WHITE CONTAINER)                 */}
        {/* ============================================================== */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 mb-6 shadow-2xs">
          {/* Header Row: Title & Tabs */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5 pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                {activeTab === 'myevents'
                  ? 'Your Events'
                  : activeTab === 'past'
                  ? 'Past Events'
                  : 'Recommended for you'}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {activeTab === 'myevents'
                  ? 'Events you are organizing or attending'
                  : activeTab === 'past'
                  ? 'Events that have concluded'
                  : 'Professional networking and learning sessions tailored for you'}
              </p>
            </div>

            {/* View Tabs */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition ${
                  activeTab === 'discover'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Discover
              </button>
              {session && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('myevents')}
                    className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition ${
                      activeTab === 'myevents'
                        ? 'bg-gray-900 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    My Events
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('past')}
                    className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition ${
                      activeTab === 'past'
                        ? 'bg-gray-900 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    Past
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Search Bar & Event Type Filters */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search events by title, description, or organizer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white pl-10 pr-4 py-2 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {['all', 'virtual', 'in-person', 'hybrid'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilterType(type)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                    filterType.toLowerCase() === type
                      ? 'border border-[#01754f] bg-[#e7f5ef] text-[#01754f]'
                      : 'border border-gray-300 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {type === 'all'
                    ? 'All Events'
                    : type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="py-20 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#0A66C2]" />
              <p className="mt-3 text-xs sm:text-sm text-gray-500">Loading events...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredEvents.length === 0 && (
            <div className="py-16 px-4 text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                <Calendar className="h-8 w-8" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">
                No events found
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto mb-4">
                {searchTerm
                  ? `No events match "${searchTerm}". Try a different keyword or reset filters.`
                  : activeTab === 'myevents'
                  ? "You haven't registered for or organized any events yet."
                  : activeTab === 'past'
                  ? 'There are no past events to display.'
                  : 'Be the first to create a professional event for your community!'}
              </p>
              <Link
                href="/events/create"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#004182] transition shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Create an event</span>
              </Link>
            </div>
          )}

          {/* 3-Column Event Grid (Desktop: 3, Tablet: 2, Mobile: 1) */}
          {!loading && filteredEvents.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredEvents.slice(0, visibleCount).map((event) => {
                const isOnline = event.eventType.toLowerCase() === 'virtual' || event.eventType.toLowerCase() === 'hybrid'

                return (
                  <article
                    key={event.id}
                    className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-shadow flex flex-col group"
                  >
                    {/* Event Cover Image with consistent height */}
                    <Link
                      href={`/events/${event.id}`}
                      className="block h-36 sm:h-40 w-full bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-800 relative overflow-hidden flex-shrink-0"
                    >
                      {event.coverImage ? (
                        <img
                          src={event.coverImage}
                          alt={event.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center p-4 text-white/90">
                          <div className="text-center">
                            <Calendar className="h-8 w-8 mx-auto text-blue-200 mb-1" />
                            <span className="text-xs font-semibold text-blue-100 uppercase tracking-wider">
                              MXLinkin Event
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Event Type Badge */}
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-black/60 backdrop-blur-2xs px-2.5 py-0.5 text-[10px] font-semibold text-white uppercase tracking-wider flex items-center gap-1">
                        {isOnline ? (
                          <>
                            <Video className="h-3 w-3 text-sky-400" />
                            <span>{event.eventType}</span>
                          </>
                        ) : (
                          <>
                            <MapPin className="h-3 w-3 text-emerald-400" />
                            <span>{event.eventType}</span>
                          </>
                        )}
                      </span>
                    </Link>

                    {/* Event Body */}
                    <div className="p-4 flex flex-col flex-1">
                      {/* Date & Time */}
                      <p className="text-xs font-semibold text-red-600 uppercase tracking-wide">
                        {formatEventDateTime(event.startTime)}
                      </p>

                      {/* Title */}
                      <h3 className="font-bold text-sm sm:text-base text-gray-900 line-clamp-2 mt-1 mb-1 group-hover:text-[#0A66C2] group-hover:underline">
                        <Link href={`/events/${event.id}`}>
                          {event.title}
                        </Link>
                      </h3>

                      {/* Organizer */}
                      <p className="text-xs text-gray-600 mb-1 truncate">
                        By <span className="font-medium text-gray-800">{event.organizer.name}</span>
                      </p>

                      {/* Location / Format */}
                      <p className="text-xs text-gray-500 flex items-center gap-1 mb-1 truncate">
                        {isOnline ? (
                          <>
                            <Video className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <span>Online event</span>
                          </>
                        ) : (
                          <>
                            <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <span>{event.location || 'In-person'}</span>
                          </>
                        )}
                      </p>

                      {/* Attendees */}
                      <p className="text-xs text-gray-500 flex items-center gap-1 mb-4">
                        <Users className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        <span>{event._count.attendees.toLocaleString()} {event._count.attendees === 1 ? 'attendee' : 'attendees'}</span>
                        {event.maxAttendees && <span>• max {event.maxAttendees}</span>}
                      </p>

                      {/* Bottom Action Row: View Event + Share Icon */}
                      <div className="mt-auto pt-3 border-t border-gray-100 flex items-center gap-2">
                        <Link
                          href={`/events/${event.id}`}
                          className="flex-1 rounded-full border border-[#0A66C2] bg-white py-1.5 text-xs sm:text-sm font-semibold text-[#0A66C2] hover:bg-blue-50 transition text-center"
                        >
                          View event
                        </Link>

                        {/* Share Button */}
                        <EventShareButton
                          eventId={event.id}
                          title={event.title}
                          className="h-8 w-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition shrink-0"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </EventShareButton>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. SHOW MORE OPTION                                            */}
          {/* ============================================================== */}
          {!loading && filteredEvents.length > visibleCount && (
            <div className="mt-8 text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 6)}
                className="inline-flex items-center gap-1.5 rounded-full border border-gray-400 bg-white px-6 py-2 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:border-gray-600 transition shadow-2xs"
              >
                <span>Show more</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* ============================================================== */}
        {/* 5. FOOTER LINKS (SHARED COMPACT LINKEDIN STYLE)                 */}
        {/* ============================================================== */}
        <Footer variant="compact" className="py-8" />
        </div>
      </main>
    </div>
  )
}
