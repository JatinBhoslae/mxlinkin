import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'
import { NextApiRequest } from 'next'
import { NextApiResponseServerIO } from '@/types/socket'
import { prisma } from '@/lib/db'
import { getSocketCorsOrigins } from '@/lib/socket-config'

export const config = {
  api: {
    bodyParser: false,
  },
}

// Track active users
const activeUsers = new Map<string, Set<string>>()

const ioHandler = (req: NextApiRequest, res: NextApiResponseServerIO) => {
  if (!res.socket.server.io) {
    console.log('🚀 Initializing Socket.io server for real-time features...')

    const httpServer: HTTPServer = res.socket.server as any
    const io = new SocketIOServer(httpServer, {
      path: '/api/socketio',
      addTrailingSlash: false,
      cors: {
        origin: getSocketCorsOrigins(),
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    })

    // Handle connections
    io.on('connection', (socket) => {
      console.log('✅ Client connected:', socket.id)

      // ========== USER PRESENCE ==========

      // Join user-specific room
      socket.on('join', (userId: string) => {
        socket.join(`user:${userId}`)
        if (!activeUsers.has(userId)) {
          activeUsers.set(userId, new Set())
        }
        activeUsers.get(userId)!.add(socket.id)
        console.log(`👤 User ${userId} joined (${activeUsers.get(userId)!.size} socket(s))`)
        
        // Broadcast user is online
        io.emit('user:online', { userId, timestamp: new Date() })
      })

      // Leave user-specific room
      socket.on('leave', (userId: string) => {
        socket.leave(`user:${userId}`)
        const userSockets = activeUsers.get(userId)
        if (userSockets) {
          userSockets.delete(socket.id)
          if (userSockets.size === 0) {
            activeUsers.delete(userId)
            io.emit('user:offline', { userId, timestamp: new Date() })
          }
        }
        console.log(`👤 User ${userId} left`)
      })

      // ========== MESSAGING & TYPING ==========

      // Handle typing indicators for messaging
      socket.on('typing', (data: { conversationId: string; userId: string; userName: string }) => {
        socket.to(`conversation:${data.conversationId}`).emit('user-typing', {
          userId: data.userId,
          userName: data.userName,
          timestamp: new Date(),
        })
      })

      socket.on('stop-typing', (data: { conversationId: string; userId: string }) => {
        socket.to(`conversation:${data.conversationId}`).emit('user-stopped-typing', {
          userId: data.userId,
          timestamp: new Date(),
        })
      })

      // Join conversation room
      socket.on('join-conversation', (conversationId: string) => {
        socket.join(`conversation:${conversationId}`)
        console.log(`📌 Socket ${socket.id} joined conversation ${conversationId}`)
      })

      // Leave conversation room
      socket.on('leave-conversation', (conversationId: string) => {
        socket.leave(`conversation:${conversationId}`)
        console.log(`📌 Socket ${socket.id} left conversation ${conversationId}`)
      })

      // Send new message
      socket.on('message:send', async (data: { conversationId: string; content: string; userId: string }) => {
        try {
          const message = await prisma.message.create({
            data: {
              conversationId: data.conversationId,
              authorId: data.userId,
              senderId: data.userId,
              content: data.content,
              status: 'DELIVERED',
            },
            include: {
              sender: {
                select: { id: true, name: true, image: true },
              },
            },
          })

          // Broadcast message to conversation room
          io.to(`conversation:${data.conversationId}`).emit('message:new', {
            id: message.id,
            conversationId: message.conversationId,
            sender: message.sender,
            content: message.content,
            createdAt: message.createdAt,
            status: 'DELIVERED',
          })

          console.log(`💬 Message sent in conversation ${data.conversationId}`)
        } catch (error) {
          console.error('Error sending message:', error)
          socket.emit('error', { message: 'Failed to send message' })
        }
      })

      // Mark message as read
      socket.on('message:read', async (data: { messageId: string; userId: string }) => {
        try {
          const message = await prisma.message.findUnique({
            where: { id: data.messageId },
            include: { conversation: true },
          })

          if (message) {
            await prisma.messageReadStatus.create({
              data: {
                messageId: data.messageId,
                userId: data.userId,
              },
            })

            // Notify conversation participants
            io.to(`conversation:${message.conversationId}`).emit('message:marked-read', {
              messageId: data.messageId,
              userId: data.userId,
            })
          }
        } catch (error) {
          console.error('Error marking message as read:', error)
        }
      })

      // ========== NOTIFICATIONS ==========

      socket.on('notification:subscribe', (userId: string) => {
        socket.join(`notifications:${userId}`)
        console.log(`🔔 User ${userId} subscribed to notifications`)
      })

      socket.on('notification:send', async (data: { userId: string; type: string; title: string; message: string }) => {
        try {
          const notification = await prisma.notification.create({
            data: {
              userId: data.userId,
              type: data.type as any,
              data: {
                title: data.title,
                message: data.message,
              },
            },
          })

          io.to(`notifications:${data.userId}`).emit('notification:new', {
            id: notification.id,
            type: notification.type,
            title: data.title,
            message: data.message,
            read: notification.read,
            createdAt: notification.createdAt,
          })

          console.log(`🔔 Notification sent to ${data.userId}`)
        } catch (error) {
          console.error('Error sending notification:', error)
        }
      })

      socket.on('notification:read', async (notificationId: string) => {
        try {
          await prisma.notification.update({
            where: { id: notificationId },
            data: { read: true },
          })
          socket.emit('notification:marked-read', { notificationId })
        } catch (error) {
          console.error('Error marking notification as read:', error)
        }
      })

      // ========== FEED UPDATES ==========

      socket.on('feed:subscribe', () => {
        socket.join('feed:global')
        console.log(`📰 User subscribed to global feed`)
      })

      socket.on('post:created', (data: any) => {
        io.to('feed:global').emit('feed:update', {
          type: 'post:new',
          data,
          timestamp: new Date(),
        })
        console.log(`📝 New post broadcasted to feed`)
      })

      socket.on('post:reaction', (data: { postId: string; userId: string; reactionType: string }) => {
        io.to('feed:global').emit('feed:update', {
          type: 'post:reaction',
          postId: data.postId,
          userId: data.userId,
          reactionType: data.reactionType,
          timestamp: new Date(),
        })
        console.log(`👍 Reaction on post ${data.postId}`)
      })

      // ========== DISCONNECT ==========

      socket.on('disconnect', () => {
        console.log('❌ Client disconnected:', socket.id)
        
        // Clean up user presence
        for (const [userId, sockets] of activeUsers.entries()) {
          if (sockets.has(socket.id)) {
            sockets.delete(socket.id)
            if (sockets.size === 0) {
              activeUsers.delete(userId)
              io.emit('user:offline', { userId, timestamp: new Date() })
            }
          }
        }
      })

      socket.on('error', (error) => {
        console.error('Socket error:', error)
      })
    })

    res.socket.server.io = io
  } else {
    console.log('✓ Socket.io already running')
  }
  res.end()
}

export default ioHandler
