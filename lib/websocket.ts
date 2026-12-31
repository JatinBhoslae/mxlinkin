/**
 * WebSocket/Socket.IO Real-Time Messaging Infrastructure
 * Handles live chat, typing indicators, read receipts, online presence
 */

import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer, Socket } from 'socket.io'
import { prisma } from '@/lib/prisma'

let io: SocketIOServer | null = null

// Track online users
const onlineUsers = new Map<string, string[]>() // userId -> [socketIds]
const userSessions = new Map<string, { userId: string; typing: Set<string> }>()

export function initializeSocket(server: HTTPServer): SocketIOServer {
  if (io) return io

  io = new SocketIOServer(server, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  })

  io.use(async (socket, next) => {
    try {
      const userId = socket.handshake.auth.userId
      const token = socket.handshake.auth.token

      if (!userId) {
        return next(new Error('Missing userId'))
      }

      // Store user info on socket
      socket.data.userId = userId
      socket.data.token = token
      next()
    } catch (error) {
      next(error as Error)
    }
  })

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string

    // Track online status
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, [])
    }
    onlineUsers.get(userId)!.push(socket.id)

    // Broadcast user online
    if (io) {
      io.emit('user_online', { userId, timestamp: new Date() })
    }

    // User joins personal room
    socket.join(`user:${userId}`)

    // ============ MESSAGING EVENTS ============

    // Send message
    socket.on('send_message', async (data) => {
      try {
        const { recipientId, content, conversationId } = data

        // Create or get conversation
        let convId = conversationId
        if (!convId) {
          // Find or create conversation between users
          let conversation = await prisma.conversation.findFirst({
            where: {
              participants: {
                every: {
                  userId: { in: [userId, recipientId] },
                },
              },
            },
          })

          if (!conversation) {
            conversation = await prisma.conversation.create({
              data: {
                participants: {
                  createMany: {
                    data: [{ userId }, { userId: recipientId }],
                  },
                },
              },
            })
          }
          convId = conversation.id
        }

        // Create message
        const message = await prisma.message.create({
          data: {
            conversationId: convId,
            senderId: userId,
            authorId: userId,
            content,
          },
          include: {
            sender: { select: { id: true, name: true, image: true } },
          },
        })

        // Send to recipient
        if (io) {
          io.to(`user:${recipientId}`).emit('new_message', {
            ...message,
            isRead: false,
          })
        }

        // Confirm to sender
        socket.emit('message_sent', { messageId: message.id, timestamp: new Date() })

        // Notify both users of conversation update
        if (io) {
          io.to(`user:${recipientId}`).emit('conversation_updated', {
            conversationId: convId,
            lastMessage: message.content,
            timestamp: new Date(),
          })
        }
      } catch (error) {
        console.error('Send message error:', error)
        socket.emit('error', { message: 'Failed to send message' })
      }
    })

    // Mark message as read
    socket.on('mark_read', async (data) => {
      try {
        const { messageIds } = data

        await prisma.messageReadStatus.createMany({
          data: messageIds.map((msgId: string) => ({
            messageId: msgId,
            userId,
            readAt: new Date(),
          })),
          skipDuplicates: true,
        })

        socket.broadcast.emit('messages_read', {
          userId,
          messageIds,
          timestamp: new Date(),
        })
      } catch (error) {
        console.error('Mark read error:', error)
      }
    })

    // Typing indicator
    socket.on('typing', (data) => {
      const { recipientId } = data

      if (!userSessions.has(socket.id)) {
        userSessions.set(socket.id, {
          userId,
          typing: new Set([recipientId]),
        })
      } else {
        userSessions.get(socket.id)!.typing.add(recipientId)
      }

      if (io) {
        io.to(`user:${recipientId}`).emit('user_typing', {
          userId,
          conversationId: `direct:${userId}`,
        })
      }
    })

    // Stop typing
    socket.on('stop_typing', (data) => {
      const { recipientId } = data

      const session = userSessions.get(socket.id)
      if (session) {
        session.typing.delete(recipientId)
      }

      if (io) {
        io.to(`user:${recipientId}`).emit('user_stop_typing', {
          userId,
          conversationId: `direct:${userId}`,
        })
      }
    })

    // ============ NOTIFICATION EVENTS ============

    // Subscribe to notifications
    socket.on('subscribe_notifications', () => {
      socket.join(`notifications:${userId}`)
    })

    // Unsubscribe from notifications
    socket.on('unsubscribe_notifications', () => {
      socket.leave(`notifications:${userId}`)
    })

    // ============ PRESENCE EVENTS ============

    // Request online users list
    socket.on('request_online_users', () => {
      const onlineUserIds = Array.from(onlineUsers.keys()).filter(
        (id) => onlineUsers.get(id)!.length > 0
      )

      socket.emit('online_users', {
        users: onlineUserIds,
        timestamp: new Date(),
      })
    })

    // ============ DISCONNECT ============

    socket.on('disconnect', () => {
      const socketIds = onlineUsers.get(userId) || []
      const index = socketIds.indexOf(socket.id)

      if (index > -1) {
        socketIds.splice(index, 1)
      }

      // Remove user if no more sockets
      if (socketIds.length === 0) {
        onlineUsers.delete(userId)
        if (io) {
          io.emit('user_offline', { userId, timestamp: new Date() })
        }
      }

      userSessions.delete(socket.id)
    })
  })

  return io
}

// Helper functions to emit from server
export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.IO not initialized')
  }
  return io
}

export function notifyUser(userId: string, event: string, data: any) {
  if (!io) return

  io.to(`user:${userId}`).emit(event, {
    ...data,
    timestamp: new Date(),
  })
}

export function broadcastToConversation(conversationId: string, event: string, data: any) {
  if (!io) return

  io.to(`conversation:${conversationId}`).emit(event, {
    ...data,
    timestamp: new Date(),
  })
}

export function isUserOnline(userId: string): boolean {
  return onlineUsers.has(userId) && (onlineUsers.get(userId)?.length ?? 0) > 0
}

export function getOnlineUsers(): string[] {
  return Array.from(onlineUsers.keys()).filter(
    (id) => (onlineUsers.get(id)?.length ?? 0) > 0
  )
}
