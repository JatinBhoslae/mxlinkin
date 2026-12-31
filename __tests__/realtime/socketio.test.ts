/** @jest-environment node */

import io from 'socket.io-client'
import { createServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'

describe('Socket.io Real-time Features', () => {
  let server: any
  let serverSocket: any
  let clientSocket: any
  let socketIOServer: SocketIOServer

  beforeEach((done) => {
    server = createServer()
    socketIOServer = new SocketIOServer(server, {
      cors: { origin: '*' },
      transports: ['websocket'],
    })
    server.listen(() => {
      const port = (server.address() as any).port
      clientSocket = io(`http://localhost:${port}`, {
        reconnectionDelay: 0,
        forceNew: true,
        transports: ['websocket'],
      })
      socketIOServer.on('connection', (socket) => {
        serverSocket = socket
      })
      clientSocket.on('connect', done)
    })
  })

  afterEach(() => {
    socketIOServer?.close()
    clientSocket?.close()
    server?.close()
  })

  it('should establish WebSocket connection', (done) => {
    expect(clientSocket.connected).toBe(true)
    done()
  })

  it('should handle user presence (join/leave)', (done) => {
    const userId = 'test-user-123'

    serverSocket?.on('join', (receivedUserId: string) => {
      expect(receivedUserId).toBe(userId)
      done()
    })

    clientSocket.emit('join', userId)
  })

  it('should broadcast typing indicators', (done) => {
    const typingData = {
      conversationId: 'conv-123',
      userId: 'user-123',
      userName: 'Test User',
    }

    clientSocket.on('user-typing', (data: any) => {
      expect(data.userId).toBe(typingData.userId)
      expect(data.userName).toBe(typingData.userName)
      done()
    })

    serverSocket?.on('typing', (data: any) => {
      socketIOServer.emit('user-typing', {
        userId: data.userId,
        userName: data.userName,
        timestamp: new Date(),
      })
    })

    clientSocket.emit('typing', typingData)
  })

  it('should handle conversation room management', (done) => {
    const conversationId = 'conv-456'

    serverSocket?.on('join-conversation', (id: string) => {
      serverSocket.join(`conversation:${id}`)
      expect(id).toBe(conversationId)
      expect(serverSocket.rooms.has(`conversation:${id}`)).toBe(true)
      done()
    })

    clientSocket.emit('join-conversation', conversationId)
  })

  it('should emit notifications to subscribed users', (done) => {
    const userId = 'user-456'
    const notificationData = {
      id: 'notif-123',
      type: 'mention',
      title: 'You were mentioned',
      message: 'John mentioned you in a post',
      read: false,
      timestamp: new Date(),
    }

    clientSocket.on('notification:new', (data: any) => {
      expect(data.type).toBe('mention')
      expect(data.title).toBe('You were mentioned')
      done()
    })

    serverSocket?.on('notification:subscribe', (id: string) => {
      serverSocket.join(`notifications:${id}`)
      socketIOServer.to(`notifications:${id}`).emit('notification:new', notificationData)
    })

    clientSocket.emit('notification:subscribe', userId)
  })

  it('should handle feed subscription', (done) => {
    const postData = {
      type: 'post:created',
      post: {
        id: 'post-123',
        content: 'Hello world!',
        authorId: 'user-123',
        authorName: 'Test User',
        timestamp: new Date(),
        likes: 0,
        comments: 0,
      },
    }

    clientSocket.on('feed:update', (data: any) => {
      expect(data.type).toBe('post:created')
      expect(data.post.content).toBe('Hello world!')
      done()
    })

    serverSocket?.on('feed:subscribe', () => {
      socketIOServer.emit('feed:update', postData)
    })

    clientSocket.emit('feed:subscribe')
  })

  it('should track active users online/offline status', (done) => {
    clientSocket.on('user:online', (data: any) => {
      expect(data.userId).toBeDefined()
      expect(data.timestamp).toBeDefined()
      done()
    })

    serverSocket?.emit('user:online', {
      userId: 'user-789',
      timestamp: new Date(),
    })
  })
})
