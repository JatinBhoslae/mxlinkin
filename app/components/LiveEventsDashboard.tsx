'use client'

import React, { useState, useMemo } from 'react'
import { useLiveEvents } from '@/app/hooks/useLiveEvents'
import { formatEventTime, formatEventDuration, calculateCapacity, canRegister, filterEvents } from '@/lib/live-events-utils'
import { Calendar, Clock, Users, DollarSign, Video, Search, Filter, Plus } from 'lucide-react'
import type { LiveEvent, EventType, EventStatus } from '@/lib/live-events-utils'

export default function LiveEventsDashboard() {
  const { events, loading, error, createEvent } = useLiveEvents()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<EventType | 'ALL'>('ALL')
  const [selectedStatus, setSelectedStatus] = useState<EventStatus | 'ALL'>('ALL')
  const [showPaidOnly, setShowPaidOnly] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const filteredEvents = useMemo(() => {
    const filters: any = { search: searchQuery }
    
    if (selectedType !== 'ALL') {
      filters.type = [selectedType]
    }
    if (selectedStatus !== 'ALL') {
      filters.status = [selectedStatus]
    }
    if (showPaidOnly) {
      filters.isPaid = true
    }

    return filterEvents(events, filters)
  }, [events, searchQuery, selectedType, selectedStatus, showPaidOnly])

  const upcomingEvents = filteredEvents.filter((e) => e.status === 'SCHEDULED')
  const liveEvents = filteredEvents.filter((e) => e.status === 'LIVE')
  const pastEvents = filteredEvents.filter((e) => e.status === 'COMPLETED')

  const stats = {
    totalEvents: events.length,
    upcomingEvents: upcomingEvents.length,
    liveNow: liveEvents.length,
    totalRegistrations: events.reduce((sum, e) => sum + e.registeredCount, 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading events...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-red-600">
          <p className="font-medium">Error loading events</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    )
  }

  const renderEventCard = (event: LiveEvent) => {
    const capacity = calculateCapacity(event.registeredCount, event.maxAttendees)
    const registration = canRegister(event)

    return (
      <div
        key={event.id}
        className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
      >,
        {/* Cover Image */}, {event.coverImage && (
          <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
            <img
              src={event.coverImage}
              alt={event.title}
              className="w-full h-full object-cover"
            />,
            {event.status === 'LIVE' && (
              <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1 bg-red-600 text-white rounded-full text-sm font-semibold">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                LIVE
              </div>
            )}
          </div>
        )}

        <div className="p-6">,
          {/* Event Type & Category */}
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">,
              {event.type}
            </span>
            <span className="text-xs text-gray-500">{event.category}</span>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h3>

          {/* Description */}
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">,
            {event.description}
          </p>

          {/* Host Info */}
          <div className="flex items-center gap-3 mb-4">
            <img
              src={event.hostAvatar || '/default-avatar.png'}
              alt={event.hostName}
              className="w-10 h-10 rounded-full"
            />
            <div>
              <p className="font-medium text-sm text-gray-900">{event.hostName}</p>
              <p className="text-xs text-gray-500">Host</p>
            </div>
          </div>

          {/* Event Details */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>{formatEventTime(event.scheduledStartTime)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>{formatEventDuration(event.duration)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Users className="w-4 h-4" />
              <span>
                {event.registeredCount} registered
                {event.maxAttendees && ` / ${event.maxAttendees}`}
              </span>
            </div>
            {event.isPaid && (
              <div className="flex items-center gap-2 text-sm text-green-600 font-medium">
                <DollarSign className="w-4 h-4" />
                <span>
                  {event.price} {event.currency || 'USD'}
                </span>
              </div>
            )}
          </div>

          {/* Capacity Bar */}
          {event.maxAttendees && (
            <div className="mb-4">
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>Capacity</span>
                <span>{capacity}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${
                    capacity >= 90
                      ? 'bg-red-500'
                      : capacity >= 70
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(capacity, 100)}%` }}
                ></div>
              </div>
            </div>
          )}, {/* Action Button */}, {event.status === 'LIVE' ? (
            <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium">
              <Video className="w-4 h-4" />
              Join Live Event
            </button>
          ) : registration.canRegister ? (
            <button className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium">
              Register Now
            </button>
          ) : (
            <button
              disabled
              className="w-full px-4 py-2 bg-gray-300 text-gray-600 rounded-lg cursor-not-allowed font-medium"
            >,
              {registration.reason}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">,
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Live Events & Webinars</h1>
          <p className="text-gray-600">
            Discover and join professional events, webinars, and workshops
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
        >
          <Plus className="w-4 h-4" />
          Create Event
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4">
          <p className="text-sm text-gray-600 font-medium mb-1">Total Events</p>
          <p className="text-3xl font-bold text-gray-900">{stats.totalEvents}</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4">
          <p className="text-sm text-gray-600 font-medium mb-1">Upcoming</p>
          <p className="text-3xl font-bold text-gray-900">{stats.upcomingEvents}</p>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-lg p-4">
          <p className="text-sm text-gray-600 font-medium mb-1">Live Now</p>
          <p className="text-3xl font-bold text-gray-900">{stats.liveNow}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg p-4">
          <p className="text-sm text-gray-600 font-medium mb-1">Total Registrations</p>
          <p className="text-3xl font-bold text-gray-900">{stats.totalRegistrations}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">,
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as EventType | 'ALL')}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Types</option>
            <option value="WEBINAR">Webinar</option>
            <option value="LIVE_STREAM">Live Stream</option>
            <option value="WORKSHOP">Workshop</option>
            <option value="CONFERENCE">Conference</option>
            <option value="PANEL">Panel</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as EventStatus | 'ALL')}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Status</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="LIVE">Live</option>
            <option value="COMPLETED">Completed</option>
          </select>

          {/* Paid Filter */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showPaidOnly}
              onChange={(e) => setShowPaidOnly(e.target.checked)}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm text-gray-700">Paid only</span>
          </label>
        </div>
      </div>

      {/* Live Events Section */}, {liveEvents.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Video className="w-6 h-6 text-red-600" />
            Live Now
          </h2>
          <div className="grid grid-cols-3 gap-6">,
            {liveEvents.map(renderEventCard)}
          </div>
        </div>
      )}, {/* Upcoming Events */}, {upcomingEvents.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Upcoming Events</h2>
          <div className="grid grid-cols-3 gap-6">,
            {upcomingEvents.map(renderEventCard)}
          </div>
        </div>
      )}, {/* Past Events */}, {pastEvents.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Past Events</h2>
          <div className="grid grid-cols-3 gap-6">,
            {pastEvents.map(renderEventCard)}
          </div>
        </div>
      )}, {/* Empty State */}, {filteredEvents.length === 0 && (
        <div className="text-center py-12">
          <Video className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No events found</p>
          <p className="text-gray-400 text-sm">Try adjusting your filters</p>
        </div>
      )}
    </div>
  )
}
