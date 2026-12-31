import { prisma } from './db'

export type EventType = 
  | 'profile'
  | 'feed'
  | 'messaging'
  | 'jobs'
  | 'learning'
  | 'network'
  | 'sales'
  | 'auth'

export interface AnalyticsEventData {
  userId?: string
  sessionId?: string
  eventType: EventType
  eventName: string
  properties?: Record<string, any>
}

export async function trackEvent(event: AnalyticsEventData) {
  try {
    await prisma.$executeRaw`
      INSERT INTO "AnalyticsEvent" ("userId", "sessionId", "eventType", "eventName", "properties")
      VALUES (
        ${event.userId || null}::uuid,
        ${event.sessionId || null},
        ${event.eventType},
        ${event.eventName},
        ${JSON.stringify(event.properties || {})}::jsonb
      )
    `
  } catch (error) {
    console.error('Failed to track event:', error)
  }
}

// Common event tracking helpers
export const Events = {
  // Profile events
  profileViewed: (userId: string, viewerId: string, source?: string) =>
    trackEvent({
      userId: viewerId,
      eventType: 'profile',
      eventName: 'profile_viewed',
      properties: { profileUserId: userId, source },
    }),

  profileUpdated: (userId: string, section: string) =>
    trackEvent({
      userId,
      eventType: 'profile',
      eventName: 'profile_updated',
      properties: { section },
    }),

  // Feed events
  postCreated: (userId: string, postId: string, hasMedia: boolean) =>
    trackEvent({
      userId,
      eventType: 'feed',
      eventName: 'post_created',
      properties: { postId, hasMedia },
    }),

  postEngaged: (userId: string, postId: string, action: 'like' | 'comment' | 'share') =>
    trackEvent({
      userId,
      eventType: 'feed',
      eventName: 'post_engaged',
      properties: { postId, action },
    }),

  // Messaging events
  messageSent: (userId: string, conversationId: string, isInMail: boolean) =>
    trackEvent({
      userId,
      eventType: 'messaging',
      eventName: 'message_sent',
      properties: { conversationId, isInMail },
    }),

  // Job events
  jobViewed: (userId: string, jobId: string, source?: string) =>
    trackEvent({
      userId,
      eventType: 'jobs',
      eventName: 'job_viewed',
      properties: { jobId, source },
    }),

  jobApplied: (userId: string, jobId: string) =>
    trackEvent({
      userId,
      eventType: 'jobs',
      eventName: 'job_applied',
      properties: { jobId },
    }),

  jobSaved: (userId: string, jobId: string) =>
    trackEvent({
      userId,
      eventType: 'jobs',
      eventName: 'job_saved',
      properties: { jobId },
    }),

  // Learning events
  courseEnrolled: (userId: string, courseId: string) =>
    trackEvent({
      userId,
      eventType: 'learning',
      eventName: 'course_enrolled',
      properties: { courseId },
    }),

  lessonCompleted: (userId: string, courseId: string, lessonId: string) =>
    trackEvent({
      userId,
      eventType: 'learning',
      eventName: 'lesson_completed',
      properties: { courseId, lessonId },
    }),

  courseCompleted: (userId: string, courseId: string) =>
    trackEvent({
      userId,
      eventType: 'learning',
      eventName: 'course_completed',
      properties: { courseId },
    }),

  // Network events
  connectionRequested: (userId: string, targetUserId: string) =>
    trackEvent({
      userId,
      eventType: 'network',
      eventName: 'connection_requested',
      properties: { targetUserId },
    }),

  connectionAccepted: (userId: string, fromUserId: string) =>
    trackEvent({
      userId,
      eventType: 'network',
      eventName: 'connection_accepted',
      properties: { fromUserId },
    }),

  // Sales Navigator events
  leadSaved: (userId: string, leadId: string) =>
    trackEvent({
      userId,
      eventType: 'sales',
      eventName: 'lead_saved',
      properties: { leadId },
    }),

  leadListCreated: (userId: string, listId: string) =>
    trackEvent({
      userId,
      eventType: 'sales',
      eventName: 'lead_list_created',
      properties: { listId },
    }),

  // Auth events
  userSignedIn: (userId: string, method: string) =>
    trackEvent({
      userId,
      eventType: 'auth',
      eventName: 'user_signed_in',
      properties: { method },
    }),

  userSignedUp: (userId: string, method: string) =>
    trackEvent({
      userId,
      eventType: 'auth',
      eventName: 'user_signed_up',
      properties: { method },
    }),
}
