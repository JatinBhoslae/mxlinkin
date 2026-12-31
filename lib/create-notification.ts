/**
 * Utility function to create notifications when users interact with posts
 */

export async function createPostNotification(
  recipientId: string,
  type: 'NEW_REACTION' | 'NEW_COMMENT',
  data: {
    actorId: string
    actorName: string
    actorImage?: string
    postId: string
    postPreview?: string
    commentText?: string
  }
) {
  try {
    const response = await fetch('/api/notifications/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: recipientId,
        type,
        data,
        channels: ['in_app'], // Default to in-app only, email can be controlled via user preferences
      }),
    })

    if (!response.ok) {
      console.error('Failed to create notification:', await response.json())
    }

    return response.ok
  } catch (error) {
    console.error('Error creating notification:', error)
    return false
  }
}

export async function createConnectionNotification(
  recipientId: string,
  type: 'CONNECTION_REQUEST' | 'CONNECTION_ACCEPTED',
  data: {
    actorId: string
    actorName: string
    actorImage?: string
    headline?: string
  }
) {
  try {
    const response = await fetch('/api/notifications/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: recipientId,
        type,
        data,
        channels: ['in_app'],
      }),
    })

    if (!response.ok) {
      console.error('Failed to create notification:', await response.json())
    }

    return response.ok
  } catch (error) {
    console.error('Error creating notification:', error)
    return false
  }
}
