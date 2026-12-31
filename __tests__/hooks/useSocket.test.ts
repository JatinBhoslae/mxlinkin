import { renderHook, act, waitFor } from '@testing-library/react'
import { useSocket, useMessaging, useNotifications, useFeed, usePresence } from '@/hooks/useSocket'
import { useSession } from 'next-auth/react'
import io from 'socket.io-client'

// Mock next-auth
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
}))

// Mock socket.io-client
jest.mock('socket.io-client', () => jest.fn())

describe('Socket.io Hooks - Unit Tests', () => {
  let mockSocket: any
  let mockSession: any

  beforeEach(() => {
    mockSocket = {
      connected: true,
      id: 'socket-123',
      emit: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
      disconnect: jest.fn(),
      join: jest.fn(),
    }

    mockSession = {
      user: {
        id: 'user-123',
        name: 'Test User',
        email: 'test@example.com',
      },
    }

    jest.mocked(useSession).mockReturnValue({
      data: mockSession,
      status: 'authenticated',
      update: jest.fn(),
    } as any)

    ;(io as jest.MockedFunction<typeof io>).mockReturnValue(mockSocket)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('useSocket Hook', () => {
    it('should initialize socket connection with session', () => {
      renderHook(() => useSocket())

      expect(io).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          path: '/api/socketio',
          reconnection: true,
          auth: {
            userId: mockSession.user.id,
            token: mockSession.user.name,
          },
        })
      )
    })

    it('should not connect without session', () => {
      jest.mocked(useSession).mockReturnValue({
        data: null,
        status: 'unauthenticated',
        update: jest.fn(),
      } as any)

      renderHook(() => useSocket())

      expect(io).not.toHaveBeenCalled()
    })

    it('should return socket connection state', async () => {
      const { result, rerender } = renderHook(() => useSocket())

      // Force a re-render to get the updated socket ref
      rerender()

      await waitFor(() => {
        expect(result.current.socket).toBe(mockSocket)
      })
      
      expect(result.current.isConnected).toBe(true)
    })

    it('should emit events to socket', () => {
      const { result } = renderHook(() => useSocket())

      act(() => {
        result.current.emit('test:event', { data: 'test' })
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('test:event', { data: 'test' })
    })

    it('should register event listeners', () => {
      const { result } = renderHook(() => useSocket())
      const callback = jest.fn()

      act(() => {
        result.current.on('user:online', callback)
      })

      expect(mockSocket.on).toHaveBeenCalledWith('user:online', callback)
    })

    it('should remove event listeners', () => {
      const { result } = renderHook(() => useSocket())

      act(() => {
        result.current.off('user:online')
      })

      expect(mockSocket.off).toHaveBeenCalledWith('user:online')
    })

    it('should disconnect on unmount', () => {
      const { unmount } = renderHook(() => useSocket())

      unmount()

      expect(mockSocket.disconnect).toHaveBeenCalled()
    })
  })

  describe('useMessaging Hook', () => {
    it('should send message', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useMessaging()
      })

      act(() => {
        result.current.sendMessage('conv-123', 'Hello!', 'user-123')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('message:send', {
        conversationId: 'conv-123',
        content: 'Hello!',
        userId: 'user-123',
      })
    })

    it('should subscribe to messages', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useMessaging()
      })

      const onNewMessage = jest.fn()

      act(() => {
        result.current.subscribeToMessages('conv-123', onNewMessage)
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('join-conversation', 'conv-123')
      expect(mockSocket.on).toHaveBeenCalledWith('message:new', onNewMessage)
    })

    it('should mark message as read', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useMessaging()
      })

      act(() => {
        result.current.markMessageAsRead('msg-123', 'user-123')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('message:read', {
        messageId: 'msg-123',
        userId: 'user-123',
      })
    })

    it('should send typing indicator', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useMessaging()
      })

      act(() => {
        result.current.sendTypingIndicator('conv-123', 'user-123', 'Test User')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('typing', {
        conversationId: 'conv-123',
        userId: 'user-123',
        userName: 'Test User',
      })
    })

    it('should stop typing indicator', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useMessaging()
      })

      act(() => {
        result.current.stopTypingIndicator('conv-123', 'user-123')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('stop-typing', {
        conversationId: 'conv-123',
        userId: 'user-123',
      })
    })
  })

  describe('useNotifications Hook', () => {
    it('should subscribe to notifications', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useNotifications()
      })

      const onNotification = jest.fn()

      act(() => {
        result.current.subscribeToNotifications(onNotification)
      })

      expect(mockSocket.on).toHaveBeenCalledWith('notification:new', onNotification)
    })

    it('should send notification', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useNotifications()
      })

      act(() => {
        result.current.sendNotification(
          'user-123',
          'mention',
          'You were mentioned',
          'John mentioned you in a post'
        )
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('notification:send', {
        userId: 'user-123',
        type: 'mention',
        title: 'You were mentioned',
        message: 'John mentioned you in a post',
      })
    })

    it('should mark notification as read', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useNotifications()
      })

      act(() => {
        result.current.markNotificationAsRead('notif-123')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('notification:read', 'notif-123')
    })
  })

  describe('useFeed Hook', () => {
    it('should subscribe to feed updates', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useFeed()
      })

      const onUpdate = jest.fn()

      act(() => {
        result.current.subscribeFeedUpdates(onUpdate)
      })

      expect(mockSocket.on).toHaveBeenCalledWith('feed:update', onUpdate)
    })

    it('should create post', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useFeed()
      })

      const postData = {
        content: 'Hello world!',
        authorId: 'user-123',
        authorName: 'Test User',
      }

      act(() => {
        result.current.createPost(postData)
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('post:created', postData)
    })

    it('should add reaction', () => {
      const { result } = renderHook(() => {
        useSocket()
        return useFeed()
      })

      act(() => {
        result.current.addReaction('post-123', 'user-123', 'like')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('post:reaction', {
        postId: 'post-123',
        userId: 'user-123',
        reactionType: 'like',
      })
    })
  })

  describe('usePresence Hook', () => {
    it('should subscribe to presence changes', () => {
      const { result } = renderHook(() => {
        useSocket()
        return usePresence()
      })

      const onOnline = jest.fn()
      const onOffline = jest.fn()

      act(() => {
        result.current.subscribePresence(onOnline, onOffline)
      })

      expect(mockSocket.on).toHaveBeenCalledWith('user:online', onOnline)
      expect(mockSocket.on).toHaveBeenCalledWith('user:offline', onOffline)
    })

    it('should set presence status', () => {
      const { result } = renderHook(() => {
        useSocket()
        return usePresence()
      })

      act(() => {
        result.current.setPresence('online')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('presence:update', {
        userId: mockSession.user.id,
        status: 'online',
        lastSeen: expect.any(Date),
      })
    })

    it('should set away status', () => {
      const { result } = renderHook(() => {
        useSocket()
        return usePresence()
      })

      act(() => {
        result.current.setPresence('away')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('presence:update', {
        userId: mockSession.user.id,
        status: 'away',
        lastSeen: expect.any(Date),
      })
    })

    it('should set offline status', () => {
      const { result } = renderHook(() => {
        useSocket()
        return usePresence()
      })

      act(() => {
        result.current.setPresence('offline')
      })

      expect(mockSocket.emit).toHaveBeenCalledWith('presence:update', {
        userId: mockSession.user.id,
        status: 'offline',
        lastSeen: expect.any(Date),
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle emit when socket is not connected', () => {
      mockSocket.connected = false

      const { result } = renderHook(() => useSocket())

      act(() => {
        result.current.emit('test:event', { data: 'test' })
      })

      // Should either not emit or handle gracefully
      expect(mockSocket.emit).not.toHaveBeenCalled()
    })

    it('should handle null socket gracefully', () => {
      jest.mocked(io).mockReturnValue(null as any)

      const { result } = renderHook(() => useSocket())

      expect(result.current.socket).toBeNull()
      expect(result.current.isConnected).toBe(false)
    })
  })

  describe('Connection Lifecycle', () => {
    it('should handle connection and disconnect events', () => {
      const connectCallback = jest.fn()
      const disconnectCallback = jest.fn()

      mockSocket.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'connect') connectCallback()
        if (event === 'disconnect') disconnectCallback()
      })

      renderHook(() => useSocket())

      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function))
    })

    it('should handle connection errors', () => {
      const errorCallback = jest.fn()

      mockSocket.on.mockImplementation((event: string, callback: Function) => {
        if (event === 'connect_error') errorCallback()
      })

      renderHook(() => useSocket())

      expect(mockSocket.on).toHaveBeenCalledWith('connect_error', expect.any(Function))
    })
  })
})
