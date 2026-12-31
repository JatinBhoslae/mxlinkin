/**
 * Live Events & Webinars Utilities
 * MXLinkin Live equivalent with streaming, registration, analytics
 */

export type EventType = 'WEBINAR' | 'LIVE_STREAM' | 'WORKSHOP' | 'CONFERENCE' | 'PANEL'
export type EventStatus = 'DRAFT' | 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED'
export type AttendeeRole = 'HOST' | 'CO_HOST' | 'SPEAKER' | 'PANELIST' | 'ATTENDEE'
export type RegistrationStatus = 'REGISTERED' | 'WAITLIST' | 'CANCELLED' | 'ATTENDED' | 'NO_SHOW'

export interface LiveEvent {
  id: string
  title: string
  description: string
  type: EventType
  status: EventStatus
  hostId: string
  hostName: string
  hostAvatar?: string
  coHosts: EventHost[]
  speakers: EventSpeaker[]
  coverImage?: string
  scheduledStartTime: string
  scheduledEndTime: string
  actualStartTime?: string
  actualEndTime?: string
  duration: number // minutes
  maxAttendees?: number
  registeredCount: number
  attendedCount: number
  isPaid: boolean
  price?: number
  currency?: string
  tags: string[]
  category: string
  isRecorded: boolean
  recordingUrl?: string
  streamUrl?: string
  chatEnabled: boolean
  qaEnabled: boolean
  pollsEnabled: boolean
  createdAt: string
  updatedAt: string
}

export interface EventHost {
  userId: string
  name: string
  avatar?: string
  title?: string
  role: AttendeeRole
}

export interface EventSpeaker {
  userId: string
  name: string
  avatar?: string
  title?: string
  bio?: string
  topic?: string
  sessionTime?: string
}

export interface EventRegistration {
  id: string
  eventId: string
  userId: string
  userName: string
  userEmail: string
  status: RegistrationStatus
  registeredAt: string
  attendedAt?: string
  questions?: RegistrationQuestion[]
  paymentStatus?: 'PENDING' | 'COMPLETED' | 'REFUNDED'
  paymentId?: string
  remindersSent: number
}

export interface RegistrationQuestion {
  question: string
  answer: string
  required: boolean
}

export interface EventPoll {
  id: string
  eventId: string
  question: string
  options: PollOption[]
  totalVotes: number
  isActive: boolean
  createdAt: string
  endedAt?: string
}

export interface PollOption {
  id: string
  text: string
  votes: number
  percentage: number
}

export interface EventQuestion {
  id: string
  eventId: string
  userId: string
  userName: string
  userAvatar?: string
  question: string
  upvotes: number
  isAnswered: boolean
  answer?: string
  answeredBy?: string
  answeredAt?: string
  createdAt: string
}

export interface EventAnalytics {
  eventId: string
  totalRegistrations: number
  totalAttendees: number
  peakConcurrentViewers: number
  averageWatchTime: number // minutes
  completionRate: number // percentage
  engagementRate: number // percentage
  chatMessages: number
  questionsAsked: number
  pollsCompleted: number
  revenueGenerated: number
  viewersByLocation: Record<string, number>
  viewersByDevice: Record<string, number>
  attendanceTimeline: TimelinePoint[]
  dropOffPoints: number[]
}

export interface TimelinePoint {
  timestamp: string
  viewers: number
}

export interface EventSettings {
  autoRecord: boolean
  allowReplays: boolean
  replayAvailableDays: number
  requireRegistration: boolean
  approveRegistrations: boolean
  sendReminders: boolean
  reminderIntervals: number[] // hours before event
  enableWaitlist: boolean
  enableChat: boolean
  enableQA: boolean
  enablePolls: boolean
  enableScreenShare: boolean
  allowAnonymousQuestions: boolean
  moderateQuestions: boolean
  showAttendeeCount: boolean
  allowRecording: boolean
}

export interface StreamQuality {
  resolution: '720p' | '1080p' | '4K'
  bitrate: number
  fps: number
}

/**
 * Format event date/time for display
 */
export function formatEventTime(timestamp: string): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = date.getTime() - now.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (diff < 0) {
    // Past event
    if (Math.abs(days) === 0) return 'Today'
    if (Math.abs(days) === 1) return 'Yesterday'
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  // Future event
  if (days > 7) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }
  if (days > 0) return `In ${days} day${days > 1 ? 's' : ''}`
  if (hours > 0) return `In ${hours} hour${hours > 1 ? 's' : ''}`
  if (minutes > 0) return `In ${minutes} minute${minutes > 1 ? 's' : ''}`
  return 'Starting now'
}

/**
 * Format event duration
 */
export function formatEventDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

/**
 * Calculate event capacity percentage
 */
export function calculateCapacity(registered: number, max?: number): number {
  if (!max) return 0
  return Math.round((registered / max) * 100)
}

/**
 * Validate if user can register
 */
export function canRegister(event: LiveEvent): {
  canRegister: boolean
  reason?: string
} {
  if (event.status === 'CANCELLED') {
    return { canRegister: false, reason: 'Event has been cancelled' }
  }

  if (event.status === 'COMPLETED') {
    return { canRegister: false, reason: 'Event has ended' }
  }

  if (event.maxAttendees && event.registeredCount >= event.maxAttendees) {
    return { canRegister: false, reason: 'Event is at full capacity' }
  }

  const startTime = new Date(event.scheduledStartTime)
  if (startTime < new Date()) {
    return { canRegister: false, reason: 'Event has already started' }
  }

  return { canRegister: true }
}

/**
 * Sort events by various criteria
 */
export function sortEvents(
  events: LiveEvent[],
  sortBy: 'date' | 'popularity' | 'price' = 'date'
): LiveEvent[] {
  return [...events].sort((a, b) => {
    switch (sortBy) {
      case 'date':
        return new Date(a.scheduledStartTime).getTime() - new Date(b.scheduledStartTime).getTime()
      case 'popularity':
        return b.registeredCount - a.registeredCount
      case 'price':
        return (a.price || 0) - (b.price || 0)
      default:
        return 0
    }
  })
}

/**
 * Filter events by criteria
 */
export function filterEvents(
  events: LiveEvent[],
  filters: {
    type?: EventType[]
    status?: EventStatus[]
    isPaid?: boolean
    category?: string
    search?: string
  }
): LiveEvent[] {
  return events.filter((event) => {
    if (filters.type && !filters.type.includes(event.type)) return false
    if (filters.status && !filters.status.includes(event.status)) return false
    if (filters.isPaid !== undefined && event.isPaid !== filters.isPaid) return false
    if (filters.category && event.category !== filters.category) return false
    if (filters.search) {
      const search = filters.search.toLowerCase()
      const matchesTitle = event.title.toLowerCase().includes(search)
      const matchesDescription = event.description.toLowerCase().includes(search)
      const matchesTags = event.tags.some((tag) => tag.toLowerCase().includes(search))
      if (!matchesTitle && !matchesDescription && !matchesTags) return false
    }
    return true
  })
}

/**
 * Calculate engagement score
 */
export function calculateEngagement(analytics: EventAnalytics): number {
  const registrationRate = analytics.totalAttendees / Math.max(analytics.totalRegistrations, 1)
  const completionRate = analytics.completionRate / 100
  const interactionRate =
    (analytics.chatMessages + analytics.questionsAsked + analytics.pollsCompleted) /
    Math.max(analytics.totalAttendees, 1)

  return Math.round((registrationRate * 0.3 + completionRate * 0.4 + interactionRate * 0.3) * 100)
}

/**
 * Generate event reminder schedule
 */
export function generateReminderSchedule(
  eventTime: string,
  intervals: number[]
): Date[] {
  const eventDate = new Date(eventTime)
  return intervals
    .map((hours) => {
      const reminderDate = new Date(eventDate)
      reminderDate.setHours(reminderDate.getHours() - hours)
      return reminderDate
    })
    .filter((date) => date > new Date())
    .sort((a, b) => a.getTime() - b.getTime())
}

/**
 * Validate event time slot
 */
export function validateEventSlot(
  startTime: string,
  duration: number,
  existingEvents: LiveEvent[]
): { isValid: boolean; conflicts: LiveEvent[] } {
  const start = new Date(startTime)
  const end = new Date(start.getTime() + duration * 60000)

  const conflicts = existingEvents.filter((event) => {
    const eventStart = new Date(event.scheduledStartTime)
    const eventEnd = new Date(event.scheduledEndTime)

    return (
      (start >= eventStart && start < eventEnd) ||
      (end > eventStart && end <= eventEnd) ||
      (start <= eventStart && end >= eventEnd)
    )
  })

  return {
    isValid: conflicts.length === 0,
    conflicts,
  }
}

/**
 * Calculate revenue metrics
 */
export function calculateRevenue(event: LiveEvent, registrations: EventRegistration[]): {
  totalRevenue: number
  completedPayments: number
  pendingPayments: number
  refunds: number
} {
  const completed = registrations.filter((r) => r.paymentStatus === 'COMPLETED')
  const pending = registrations.filter((r) => r.paymentStatus === 'PENDING')
  const refunded = registrations.filter((r) => r.paymentStatus === 'REFUNDED')

  return {
    totalRevenue: completed.length * (event.price || 0),
    completedPayments: completed.length,
    pendingPayments: pending.length,
    refunds: refunded.length,
  }
}
