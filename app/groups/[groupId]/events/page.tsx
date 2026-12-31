'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle,
  Clock,
  MapPin,
  Plus,
  Search,
  Share2,
  Users,
  Video,
  XCircle,
} from 'lucide-react'

type GroupEvent = {
  id: string
  title: string
  description: string
  type: 'online' | 'in-person' | 'hybrid'
  date: string
  startTime: string
  endTime: string
  location?: string
  meetingLink?: string
  maxAttendees?: number
  attendees: number
  rsvpStatus: 'going' | 'maybe' | 'not-going' | 'pending'
  organizer: {
    name: string
    title: string
    avatarUrl: string
  }
}

const mockEvents: GroupEvent[] = [
  {
    id: '1',
    title: 'Web3 & Blockchain: The Future of Decentralized Apps',
    description:
      "Join us for an in-depth discussion about the latest trends in Web3 and blockchain technology. We'll cover smart contracts, DeFi, NFTs, and more.",
    type: 'online',
    date: '2026-04-10',
    startTime: '18:00',
    endTime: '19:30',
    meetingLink: 'https://meet.google.com/abc-defg-hij',
    maxAttendees: 100,
    attendees: 73,
    rsvpStatus: 'going',
    organizer: {
      name: 'Sarah Chen',
      title: 'Blockchain Developer',
      avatarUrl: 'https://i.pravatar.cc/150?img=1',
    },
  },
  {
    id: '2',
    title: 'React Performance Optimization Workshop',
    description:
      'Learn advanced techniques for optimizing React applications, including code splitting, lazy loading, memoization, and profiling.',
    type: 'online',
    date: '2026-04-15',
    startTime: '14:00',
    endTime: '16:00',
    meetingLink: 'https://zoom.us/j/123456789',
    maxAttendees: 50,
    attendees: 42,
    rsvpStatus: 'maybe',
    organizer: {
      name: 'Michael Rodriguez',
      title: 'Senior Frontend Engineer',
      avatarUrl: 'https://i.pravatar.cc/150?img=2',
    },
  },
  {
    id: '3',
    title: 'SF Tech Networking Meetup',
    description:
      'Connect with fellow developers, designers, and tech enthusiasts in the San Francisco Bay Area. Food and drinks provided.',
    type: 'in-person',
    date: '2026-04-20',
    startTime: '18:30',
    endTime: '21:00',
    location: 'WeWork, 2 Embarcadero Center, San Francisco, CA',
    maxAttendees: 75,
    attendees: 58,
    rsvpStatus: 'going',
    organizer: {
      name: 'Emily Park',
      title: 'Community Manager',
      avatarUrl: 'https://i.pravatar.cc/150?img=3',
    },
  },
  {
    id: '4',
    title: 'AI & Machine Learning Panel Discussion',
    description:
      'Industry experts discuss the latest advancements in AI and ML, including large language models, computer vision, and ethical deployment.',
    type: 'hybrid',
    date: '2026-04-25',
    startTime: '17:00',
    endTime: '18:30',
    location: 'Stanford University, Gates Computer Science Building',
    meetingLink: 'https://meet.google.com/xyz-abcd-efg',
    maxAttendees: 200,
    attendees: 142,
    rsvpStatus: 'pending',
    organizer: {
      name: 'Dr. David Kim',
      title: 'AI Researcher',
      avatarUrl: 'https://i.pravatar.cc/150?img=4',
    },
  },
]

function getEventTypeIcon(type: GroupEvent['type']) {
  if (type === 'online') return <Video className="h-4 w-4" />
  if (type === 'in-person') return <MapPin className="h-4 w-4" />
  return <Users className="h-4 w-4" />
}

function getEventTypeColor(type: GroupEvent['type']) {
  if (type === 'online') return 'bg-blue-100 text-blue-700'
  if (type === 'in-person') return 'bg-green-100 text-green-700'
  return 'bg-purple-100 text-purple-700'
}

function getRSVPBadge(status: GroupEvent['rsvpStatus']) {
  if (status === 'going') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
        <CheckCircle className="h-4 w-4" />
        Going
      </span>
    )
  }

  if (status === 'maybe') {
    return <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-700">Maybe</span>
  }

  if (status === 'not-going') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-700">
        <XCircle className="h-4 w-4" />
        Not going
      </span>
    )
  }

  return <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">Pending</span>
}

export default function GroupEventsPage() {
  const router = useRouter()
  const params = useParams()
  const groupId = (params?.groupId as string) || ''
  const [events, setEvents] = useState<GroupEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<GroupEvent | null>(null)

  useEffect(() => {
    const loadEvents = async () => {
      setLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 200))
      setEvents(mockEvents)
      setLoading(false)
    }

    void loadEvents()
  }, [groupId])

  const filteredEvents = useMemo(() => {
    const now = new Date()

    return events.filter((event) => {
      const eventDate = new Date(event.date)
      const matchesSearch =
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesFilter =
        filter === 'all' ||
        (filter === 'upcoming' && eventDate >= now) ||
        (filter === 'past' && eventDate < now)

      return matchesSearch && matchesFilter
    })
  }, [events, filter, searchQuery])

  const handleRSVP = (eventId: string, status: 'going' | 'maybe' | 'not-going') => {
    setEvents((currentEvents) =>
      currentEvents.map((event) => (event.id === eventId ? { ...event, rsvpStatus: status } : event)),
    )
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1128px] px-6 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-1/3 rounded bg-gray-300" />
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-48 rounded bg-gray-300" />
            ))}
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-[1128px] px-6 py-6">
      <button
        onClick={() => router.push(`/groups/${groupId}`)}
        className="mb-4 flex items-center gap-2 text-gray-600 transition hover:text-gray-900"
      >
        <ArrowLeft className="h-5 w-5" />
        Back to Group
      </button>

      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="mb-2 flex items-center gap-3 text-3xl font-bold text-gray-900">
            <Calendar className="h-8 w-8 text-blue-700" />
            Group Events
          </h1>
          <p className="text-gray-600">Discover and join events hosted by this group.</p>
        </div>
        <button className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800">
          <Plus className="h-5 w-5" />
          Create Event
        </button>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-1 text-sm text-gray-600">Total Events</p>
              <p className="text-3xl font-bold text-gray-900">{events.length}</p>
            </div>
            <Calendar className="h-12 w-12 rounded-lg bg-blue-50 p-2 text-blue-100" />
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-1 text-sm text-gray-600">Your RSVPs</p>
              <p className="text-3xl font-bold text-gray-900">
                {events.filter((event) => event.rsvpStatus === 'going' || event.rsvpStatus === 'maybe').length}
              </p>
            </div>
            <CheckCircle className="h-12 w-12 rounded-lg bg-green-50 p-2 text-green-100" />
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-1 text-sm text-gray-600">Total Attendees</p>
              <p className="text-3xl font-bold text-gray-900">{events.reduce((sum, event) => sum + event.attendees, 0)}</p>
            </div>
            <Users className="h-12 w-12 rounded-lg bg-purple-50 p-2 text-purple-100" />
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-1 text-sm text-gray-600">Online Events</p>
              <p className="text-3xl font-bold text-gray-900">
                {events.filter((event) => event.type === 'online' || event.type === 'hybrid').length}
              </p>
            </div>
            <Video className="h-12 w-12 rounded-lg bg-orange-50 p-2 text-orange-100" />
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search events..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            {(['all', 'upcoming', 'past'] as const).map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-4 py-2 font-semibold transition ${
                  filter === item ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredEvents.length > 0 ? (
        <div className="space-y-6">
          {filteredEvents.map((event) => (
            <div key={event.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:border-gray-300">
              <div className="md:flex">
                <div className="flex h-48 items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800 md:h-auto md:w-1/3">
                  <Calendar className="h-16 w-16 text-white" />
                </div>
                <div className="flex-1 p-6">
                  <div className="mb-4 flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-3">
                        <h3 className="text-xl font-bold text-gray-900">{event.title}</h3>
                        <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${getEventTypeColor(event.type)}`}>
                          {getEventTypeIcon(event.type)}
                          {event.type === 'in-person' ? 'In Person' : event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                        </span>
                      </div>
                      <p className="mb-4 text-gray-700">{event.description}</p>
                    </div>
                    {getRSVPBadge(event.rsvpStatus)}
                  </div>

                  <div className="mb-4 grid gap-4 md:grid-cols-2">
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        {new Date(event.date).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                          weekday: 'long',
                        })}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {event.startTime} - {event.endTime}
                      </div>
                      {event.location ? (
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          {event.location}
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-3">
                        <img src={event.organizer.avatarUrl} alt={event.organizer.name} className="h-10 w-10 rounded-full" />
                        <div>
                          <p className="font-semibold text-gray-900">{event.organizer.name}</p>
                          <p className="text-gray-600">{event.organizer.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Users className="h-4 w-4" />
                        {event.attendees}
                        {event.maxAttendees ? ` / ${event.maxAttendees}` : ''} attendees
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {event.rsvpStatus === 'pending' || event.rsvpStatus === 'not-going' ? (
                      <>
                        <button
                          onClick={() => handleRSVP(event.id, 'going')}
                          className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2 text-white transition hover:bg-blue-800"
                        >
                          <CheckCircle className="h-4 w-4" />
                          I'm Going
                        </button>
                        <button
                          onClick={() => handleRSVP(event.id, 'maybe')}
                          className="rounded-lg border border-gray-300 px-6 py-2 font-semibold text-gray-900 transition hover:bg-gray-50"
                        >
                          Maybe
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setSelectedEvent(event)}
                          className="rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white transition hover:bg-blue-800"
                        >
                          View Details
                        </button>
                        <button
                          onClick={() => handleRSVP(event.id, 'not-going')}
                          className="rounded-lg border border-gray-300 px-6 py-2 font-semibold text-gray-900 transition hover:bg-gray-50"
                        >
                          Cancel RSVP
                        </button>
                      </>
                    )}
                    <button className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900 transition hover:bg-gray-50">
                      <Share2 className="h-4 w-4" />
                    </button>
                    <button className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900 transition hover:bg-gray-50">
                      <Bell className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white p-12 text-center">
          <Calendar className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <h3 className="mb-2 text-xl font-bold text-gray-900">No events found</h3>
          <p className="mb-6 text-gray-600">
            {searchQuery || filter !== 'all'
              ? 'Try adjusting your search or filters.'
              : 'Be the first to create an event for this group.'}
          </p>
          {!searchQuery && filter === 'all' ? (
            <button className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800">
              <Plus className="h-5 w-5" />
              Create Event
            </button>
          ) : null}
        </div>
      )}

      {selectedEvent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">{selectedEvent.title}</h2>
                <p className="mt-2 text-sm text-gray-600">{selectedEvent.description}</p>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Format</p>
                <p className="mt-2 text-sm text-gray-900">{selectedEvent.type}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Attendees</p>
                <p className="mt-2 text-sm text-gray-900">
                  {selectedEvent.attendees}
                  {selectedEvent.maxAttendees ? ` / ${selectedEvent.maxAttendees}` : ''}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}