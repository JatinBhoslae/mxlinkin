import { Server, Socket } from 'socket.io'
import { NextApiRequest, NextApiResponse } from 'next'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { getSocketCorsOrigins } from '@/lib/socket-config'

const connectedUsers: Map<string, Socket> = new Map()

export function initializeSocket(server: any) {
  const io = new Server(server, {
    cors: {
      origin: getSocketCorsOrigins(),
      methods: ['GET', 'POST']
    }
  })

  io.on('connection', async (socket: Socket) => {
    console.log(`User connected: ${socket.id}`)

    // Get user from handshake
    const token = socket.handshake.auth.token
    let userId: string | null = null

    try {
      // Verify token and get userId (implement JWT verification)
      if (token) {
        // userId = verifyToken(token)?.userId
      }
    } catch (error) {
      console.error('Socket authentication failed:', error)
      socket.disconnect()
      return
    }

    if (userId) {
      connectedUsers.set(userId, socket)

      // Join user-specific room
      socket.join(`user:${userId}`)

      // Broadcast user online status
      io.emit('user:online', { userId, timestamp: new Date() })

      // Handle real-time events
      socket.on('message:send', async (data) => {
        try {
          const { conversationId, content } = data

          // Save message to database
          const message = await prisma.message.create({
            data: {
              conversationId,
              senderId: userId!,
              authorId: userId!,
              content
            },
            include: {
              sender: {
                select: {
                  id: true,
                  name: true,
                  image: true
                }
              }
            }
          })

          // Broadcast to conversation room
          io.to(`conversation:${conversationId}`).emit('message:new', message)
        } catch (error) {
          console.error('Error sending message:', error)
          socket.emit('error', 'Failed to send message')
        }
      })

      socket.on('typing:start', (data) => {
        const { conversationId } = data
        socket.to(`conversation:${conversationId}`).emit('typing:start', {
          userId,
          conversationId
        })
      })

      socket.on('typing:stop', (data) => {
        const { conversationId } = data
        socket.to(`conversation:${conversationId}`).emit('typing:stop', {
          userId,
          conversationId
        })
      })

      socket.on('notification:read', async (data) => {
        try {
          const { notificationId } = data
          await prisma.notification.update({
            where: { id: notificationId },
            data: {
              read: true
            }
          })

          socket.emit('notification:read:confirmed', { notificationId })
        } catch (error) {
          console.error('Error reading notification:', error)
        }
      })

      socket.on('post:like', async (data) => {
        try {
          const { postId } = data

          const existingReaction = await prisma.reaction.findUnique({
            where: {
              postId_userId: {
                postId,
                userId
              }
            }
          })

          if (existingReaction) {
            await prisma.reaction.delete({
              where: {
                postId_userId: {
                  postId,
                  userId
                }
              }
            })
            io.emit('post:unlike', { postId, userId })
          } else {
            await prisma.reaction.create({
              data: { 
                postId, 
                userId,
                type: 'LIKE'
              }
            })
            io.emit('post:liked', { postId, userId })
          }
        } catch (error) {
          console.error('Error liking post:', error)
        }
      })
    }

    socket.on('disconnect', () => {
      if (userId) {
        connectedUsers.delete(userId)
        io.emit('user:offline', { userId, timestamp: new Date() })
        console.log(`User disconnected: ${userId}`)
      }
    })
  })

  return io
}

export function getConnectedUsers() {
  return Array.from(connectedUsers.keys())
}
