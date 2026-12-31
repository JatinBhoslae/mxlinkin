'use client'
/* eslint-disable @next/next/no-img-element */

import { MapPin, Users, Clock, Video } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface EventCardProps {
  event: {
    id: string
    title: string
    description?: string
    startDate: string
    endDate?: string
    location?: string
    isVirtual?: boolean
    attendeeCount?: number
    isAttending?: boolean
    group?: {
      id: string
      name: string
    }
    organizer?: {
      id: string
      name: string
      image?: string
    }
  }
  onAttend?: (id: string) => void
  onCancel?: (id: string) => void
}

export function EventCard({ event, onAttend, onCancel }: EventCardProps) {
  const [isAttending, setIsAttending] = useState(event.isAttending || false)

  const handleAttend = () => {
    setIsAttending(true)
    onAttend?.(event.id)
  }

  const handleCancel = () => {
    setIsAttending(false)
    onCancel?.(event.id)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit'
    })
  }

  const isUpcoming = new Date(event.startDate) > new Date()
  const isPast = new Date(event.startDate) < new Date()

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      {/* Date Badge */}
      <div className="flex gap-4 mb-4">
        <div className="flex-shrink-0 w-16 h-16 bg-blue-50 rounded-lg flex flex-col items-center justify-center border-2 border-blue-200">
          <div className="text-xs font-semibold text-blue-600 uppercase">
            {new Date(event.startDate).toLocaleDateString('en-US', { month: 'short' })}
          </div>
          <div className="text-2xl font-bold text-blue-900">
            {new Date(event.startDate).getDate()}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <Link href={`/events/${event.id}`}>
            <h3 className="font-bold text-lg text-gray-900 hover:text-blue-600 mb-1 line-clamp-2">
              {event.title}
            </h3>
          </Link>
          
          {/* Event Meta */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="h-4 w-4 flex-shrink-0" />
              <span>{formatDate(event.startDate)} at {formatTime(event.startDate)}</span>
            </div>
            
            {event.location && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                {event.isVirtual ? (
                  <>
                    <Video className="h-4 w-4 flex-shrink-0" />
                    <span>Virtual Event</span>
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4 flex-shrink-0" />
                    <span className="line-clamp-1">{event.location}</span>
                  </>
                )}
              </div>
            )}
            
            {event.attendeeCount !== undefined && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Users className="h-4 w-4 flex-shrink-0" />
                <span>{event.attendeeCount} {event.attendeeCount === 1 ? 'attendee' : 'attendees'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      {event.description && (
        <p className="text-sm text-gray-600 line-clamp-2 mb-4">
          {event.description}
        </p>
      )}

      {/* Group/Organizer Info */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
        <div className="flex items-center gap-2 min-w-0">
          {event.organizer && (
            <>
              <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                {event.organizer.image ? (
                  <img src={event.organizer.image} alt={event.organizer.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white text-sm font-semibold">
                    {event.organizer.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="text-sm text-gray-600 min-w-0">
                <span className="font-medium">{event.organizer.name}</span>
                {event.group && (
                  <> • <Link href={`/groups/${event.group.id}`} className="hover:text-blue-600">{event.group.name}</Link></>
                )}
              </div>
            </>
          )}
        </div>
        
        {isPast && (
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">Past</span>
        )}
      </div>

      {/* Action Button */}
      {isUpcoming && (
        <div>
          {isAttending ? (
            <button
              onClick={handleCancel}
              className="w-full border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              Cancel RSVP
            </button>
          ) : (
            <button
              onClick={handleAttend}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              Attend
            </button>
          )}
        </div>
      )}
    </div>
  )
}
