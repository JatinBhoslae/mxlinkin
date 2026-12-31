/**
 * EventCard Component
 * Displays group event information in a card format
 */

'use client'

import { Calendar, MapPin, Users, Video, Clock } from 'lucide-react'
import { formatEventDateRange, isUpcomingEvent, isEventFull } from '@/lib/groups-utils'
import type { GroupEvent } from '@/lib/groups-utils'

export interface EventCardProps {
  /** Event data to display */
  event: GroupEvent
  /** Callback when RSVP button is clicked */
  onRSVP?: (eventId: string) => void
  /** Callback when card is clicked */
  onClick?: (eventId: string) => void
  /** Whether user has RSVP'd */
  hasRSVPd?: boolean
  /** Loading state */
  loading?: boolean
}

export default function EventCard({
  event,
  onRSVP,
  onClick,
  hasRSVPd = false,
  loading = false
}: EventCardProps) {
  const dateRange = formatEventDateRange(event)
  const upcoming = isUpcomingEvent(event)
  const isFull = isEventFull(event)

  // Get event type badge color
  const getEventTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'webinar':
        return 'bg-blue-100 text-blue-700'
      case 'meetup':
        return 'bg-purple-100 text-purple-700'
      case 'workshop':
        return 'bg-green-100 text-green-700'
      case 'conference':
        return 'bg-orange-100 text-orange-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const typeBadgeColor = getEventTypeBadgeColor(event.type)

  return (
    <div
      className="bg-white rounded-lg border hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
      onClick={() => onClick && onClick(event.id)}
    >
      {/* Event Image */}
      <div className="relative h-48 bg-gradient-to-br from-indigo-500 to-purple-600">
        {event.image && (
          <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
        )}
        {/* Event Type Badge */}
        <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold ${typeBadgeColor}`}>
          {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
        </div>
        {/* Virtual Badge */}
        {event.isVirtual && (
          <div className="absolute top-3 left-3 px-3 py-1 bg-white bg-opacity-90 rounded-full text-xs font-semibold text-gray-700 flex items-center gap-1">
            <Video className="w-3 h-3" />
            Virtual
          </div>
        )}
        {/* Full Badge */}
        {isFull && (
          <div className="absolute bottom-3 right-3 px-3 py-1 bg-red-600 text-white rounded-full text-xs font-semibold">
            Full
          </div>
        )}
      </div>

      {/* Event Content */}
      <div className="p-4">
        {/* Title */}
        <h3 className="font-semibold text-lg mb-2 line-clamp-2">{event.title}</h3>

        {/* Date & Time */}
        <div className="flex items-start gap-2 mb-3 text-sm text-gray-600">
          <Calendar className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <p>{dateRange}</p>
          </div>
        </div>

        {/* Location */}
        <div className="flex items-start gap-2 mb-3 text-sm text-gray-600">
          {event.isVirtual ? (
            <>
              <Video className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <p>Online Event</p>
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <p className="line-clamp-1">{event.location}</p>
            </>
          )}
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-3">{event.description}</p>

        {/* Attendee Count */}
        {event.maxAttendees && (
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-gray-600" />
            <span className="text-sm text-gray-600">
              {event.attendeeCount} / {event.maxAttendees} attending
            </span>
            <div className="flex-1 bg-gray-200 rounded-full h-1.5 ml-2">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  isFull ? 'bg-red-600' : 'bg-blue-600'
                }`}
                style={{
                  width: `${Math.min(
                    (event.attendeeCount / Math.max(event.maxAttendees ?? 0, 1)) * 100,
                    100
                  )}%`
                }}
              />
            </div>
          </div>
        )}
        {/* RSVP Button */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div>
            {!upcoming && (
              <span className="text-sm text-gray-500">Event has passed</span>
            )}
          </div>
          {upcoming && !hasRSVPd && onRSVP && (
            <button
              onClick={e => {
                e.stopPropagation()
                if (!loading && !isFull) {
                  onRSVP?.(event.id)
                }
              }}
              disabled={loading || isFull}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : isFull ? 'Event Full' : 'RSVP'}
            </button>
          )}
          {hasRSVPd && upcoming && (
            <div className="flex items-center gap-2">
              <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-semibold">
                Attending
              </span>
              {event.isVirtual && event.meetingLink && (
                <a
                  href={event.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={e => e.stopPropagation()}
                  className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-semibold hover:bg-blue-200"
                >
                  Join Meeting
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}