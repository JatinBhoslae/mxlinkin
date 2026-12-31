import io, { Socket } from 'socket.io-client'

/**
 * Load Test for Real-time Features
 * Tests Socket.io performance under various load conditions
 */
describe.skip('Real-time Features - Load Tests', () => {
  const SERVER_URL = 'http://localhost:3000'
  const SOCKETIO_PATH = '/api/socketio'

  let sockets: Socket[] = []

  afterEach(() => {
    sockets.forEach((socket) => {
      if (socket.connected) {
        socket.disconnect()
      }
    })
    sockets = []
  })

  /**
   * Test: Multiple concurrent connections
   * Verifies Socket.io can handle multiple simultaneous users
   */
  it('should handle 50 concurrent connections', async () => {
    const connectionCount = 50
    const connectTimeout = 30000

    const startTime = Date.now()

    // Create 50 concurrent connections
    const connections = await Promise.all(
      Array.from({ length: connectionCount }, (_, i) =>
        new Promise<Socket>((resolve, reject) => {
          const socket = io(SERVER_URL, {
            path: SOCKETIO_PATH,
            reconnection: true,
            reconnectionDelay: 1000,
            transports: ['websocket', 'polling'],
            auth: {
              userId: `load-test-user-${i}`,
              token: `token-${i}`,
            },
          })

          const timeout = setTimeout(() => {
            socket.disconnect()
            reject(new Error(`Connection ${i} timeout`))
          }, connectTimeout)

          socket.on('connect', () => {
            clearTimeout(timeout)
            sockets.push(socket)
            resolve(socket)
          })

          socket.on('connect_error', (error) => {
            clearTimeout(timeout)
            reject(error)
          })
        })
      )
    )

    const connectionTime = Date.now() - startTime

    // All connections should succeed
    expect(connections.length).toBe(connectionCount)

    // Average connection time should be reasonable (< 10s for 50 connections)
    expect(connectionTime).toBeLessThan(10000)

    console.log(`✅ Connected ${connectionCount} users in ${connectionTime}ms`)
  }, 60000)

  /**
   * Test: Rapid message throughput
   * Tests message delivery rate with multiple users
   */
  it('should handle 100 messages per second', async () => {
    // Create 5 connections
    const userCount = 5
    const messagesPerSecond = 100
    const testDuration = 5000 // 5 seconds

    const connections = await Promise.all(
      Array.from({ length: userCount }, (_, i) =>
        new Promise<Socket>((resolve) => {
          const socket = io(SERVER_URL, {
            path: SOCKETIO_PATH,
            transports: ['websocket'],
            auth: { userId: `user-${i}` },
          })
          socket.on('connect', () => {
            sockets.push(socket)
            resolve(socket)
          })
        })
      )
    )

    const receivedMessages: number[] = new Array(userCount).fill(0)
    let totalMessages = 0

    // Setup message listeners
    connections.forEach((socket, index) => {
      socket.on('message:new', () => {
        receivedMessages[index]++
        totalMessages++
      })
    })

    const startTime = Date.now()
    let messagesSent = 0

    // Send messages rapidly
    const sendInterval = setInterval(() => {
      const now = Date.now()
      if (now - startTime > testDuration) {
        clearInterval(sendInterval)
        return
      }

      // Send from different users
      connections[messagesSent % userCount].emit('message:send', {
        conversationId: `conv-${Math.floor(messagesSent / userCount)}`,
        content: `Message ${messagesSent}`,
        userId: `user-${messagesSent % userCount}`,
      })

      messagesSent++
    }, 1000 / (messagesPerSecond / userCount))

    // Wait for test to complete
    await new Promise((resolve) => {
      setTimeout(() => {
        clearInterval(sendInterval)
        resolve(null)
      }, testDuration + 1000)
    })

    // Should have received most messages
    const successRate = (totalMessages / messagesSent) * 100
    expect(successRate).toBeGreaterThan(80) // At least 80% delivery

    console.log(
      `✅ Sent ${messagesSent} messages, received ${totalMessages} (${successRate.toFixed(1)}% success rate)`
    )
  }, 20000)

  /**
   * Test: Concurrent typing indicators
   * Tests typing event throughput
   */
  it('should handle 50+ concurrent typing indicators', async () => {
    const userCount = 50

    const connections = await Promise.all(
      Array.from({ length: userCount }, (_, i) =>
        new Promise<Socket>((resolve) => {
          const socket = io(SERVER_URL, {
            path: SOCKETIO_PATH,
            transports: ['websocket'],
            auth: { userId: `user-${i}` },
          })
          socket.on('connect', () => {
            sockets.push(socket)
            resolve(socket)
          })
        })
      )
    )

    let typingEventsReceived = 0

    // Setup typing listeners
    connections.forEach((socket) => {
      socket.on('user-typing', () => {
        typingEventsReceived++
      })
    })

    const startTime = Date.now()

    // All users send typing indicators simultaneously
    connections.forEach((socket, index) => {
      socket.emit('typing', {
        conversationId: 'conv-load-test',
        userId: `user-${index}`,
        userName: `User ${index}`,
      })
    })

    // Wait for events to propagate
    await new Promise((resolve) => setTimeout(resolve, 2000))

    const elapsed = Date.now() - startTime

    // Should have received typing events from all users
    expect(typingEventsReceived).toBeGreaterThan(userCount * 0.9) // 90% at minimum

    console.log(
      `✅ Processed ${typingEventsReceived} typing events from ${userCount} users in ${elapsed}ms`
    )
  }, 15000)

  /**
   * Test: Notification burst
   * Tests system under burst notification load
   */
  it('should handle 1000 notifications in burst', async () => {
    const targetUser = 'user-burst-test'
    const notificationCount = 1000

    const connections = await Promise.all([
      new Promise<Socket>((resolve) => {
        const socket = io(SERVER_URL, {
          path: SOCKETIO_PATH,
          transports: ['websocket'],
          auth: { userId: targetUser },
        })
        socket.on('connect', () => {
          sockets.push(socket)
          resolve(socket)
        })
      }),
      new Promise<Socket>((resolve) => {
        const socket = io(SERVER_URL, {
          path: SOCKETIO_PATH,
          transports: ['websocket'],
          auth: { userId: 'notification-sender' },
        })
        socket.on('connect', () => {
          sockets.push(socket)
          resolve(socket)
        })
      }),
    ])

    const [receiverSocket, senderSocket] = connections
    let notificationsReceived = 0

    receiverSocket.on('notification:new', () => {
      notificationsReceived++
    })

    const startTime = Date.now()

    // Send burst of notifications
    for (let i = 0; i < notificationCount; i++) {
      senderSocket.emit('notification:send', {
        userId: targetUser,
        type: 'test',
        title: `Notification ${i}`,
        message: `Test notification ${i}`,
      })
    }

    // Wait for processing
    await new Promise((resolve) => setTimeout(resolve, 5000))

    const elapsed = Date.now() - startTime

    // Should have received most notifications
    const successRate = (notificationsReceived / notificationCount) * 100
    expect(successRate).toBeGreaterThan(80)

    console.log(
      `✅ Sent ${notificationCount} notifications, received ${notificationsReceived} in ${elapsed}ms (${successRate.toFixed(1)}% success)`
    )
  }, 15000)

  /**
   * Test: Memory usage with long-lived connections
   * Verifies no memory leaks with sustained connections
   */
  it('should maintain stable memory with 20 long-lived connections', async () => {
    const userCount = 20
    const testDuration = 30000 // 30 seconds

    const initialMemory = process.memoryUsage().heapUsed / 1024 / 1024

    const connections = await Promise.all(
      Array.from({ length: userCount }, (_, i) =>
        new Promise<Socket>((resolve) => {
          const socket = io(SERVER_URL, {
            path: SOCKETIO_PATH,
            transports: ['websocket'],
            auth: { userId: `mem-test-${i}` },
          })
          socket.on('connect', () => {
            sockets.push(socket)
            resolve(socket)
          })
        })
      )
    )

    // Send regular messages during test
    const messageInterval = setInterval(() => {
      connections[0].emit('message:send', {
        conversationId: 'conv-memory-test',
        content: `Test message at ${Date.now()}`,
        userId: 'mem-test-0',
      })
    }, 1000)

    // Keep connections alive for test duration
    await new Promise((resolve) => setTimeout(resolve, testDuration))

    clearInterval(messageInterval)

    const finalMemory = process.memoryUsage().heapUsed / 1024 / 1024
    const memoryIncrease = finalMemory - initialMemory

    // Memory increase should be reasonable (< 50MB for 20 connections)
    expect(memoryIncrease).toBeLessThan(50)

    console.log(
      `✅ Memory test: ${initialMemory.toFixed(2)}MB → ${finalMemory.toFixed(2)}MB (increase: ${memoryIncrease.toFixed(2)}MB)`
    )
  }, 60000)

  /**
   * Test: Reconnection under load
   * Tests system behavior when many users reconnect simultaneously
   */
  it('should handle 30 simultaneous reconnections', async () => {
    const userCount = 30

    // First: establish connections
    const connections = await Promise.all(
      Array.from({ length: userCount }, (_, i) =>
        new Promise<Socket>((resolve) => {
          const socket = io(SERVER_URL, {
            path: SOCKETIO_PATH,
            transports: ['websocket', 'polling'],
            auth: { userId: `reconnect-${i}` },
          })
          socket.on('connect', () => {
            sockets.push(socket)
            resolve(socket)
          })
        })
      )
    )

    let reconnectedCount = 0

    // Setup reconnection listeners
    connections.forEach((socket) => {
      socket.on('connect', () => {
        reconnectedCount++
      })
    })

    const startTime = Date.now()

    // Trigger disconnects on all sockets
    connections.forEach((socket) => {
      socket.disconnect()
    })

    // Wait a bit then reconnect
    await new Promise((resolve) => setTimeout(resolve, 1000))

    connections.forEach((socket) => {
      socket.connect()
    })

    // Wait for reconnections
    await new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (reconnectedCount >= userCount * 0.9) {
          clearInterval(checkInterval)
          resolve(null)
        }
      }, 100)
      setTimeout(() => {
        clearInterval(checkInterval)
        resolve(null)
      }, 10000)
    })

    const elapsed = Date.now() - startTime

    expect(reconnectedCount).toBeGreaterThan(userCount * 0.9)

    console.log(
      `✅ ${reconnectedCount}/${userCount} users reconnected in ${elapsed}ms`
    )
  }, 30000)

  /**
   * Test: Peak load simulation
   * Simulates peak usage with all features active
   */
  it('should handle peak load simulation (all features)', async () => {
    const userCount = 20
    const testDuration = 10000

    // Create connections
    const connections = await Promise.all(
      Array.from({ length: userCount }, (_, i) =>
        new Promise<Socket>((resolve) => {
          const socket = io(SERVER_URL, {
            path: SOCKETIO_PATH,
            transports: ['websocket'],
            auth: { userId: `peak-${i}` },
          })
          socket.on('connect', () => {
            sockets.push(socket)
            resolve(socket)
          })
        })
      )
    )

    let events = {
      messages: 0,
      typing: 0,
      notifications: 0,
      posts: 0,
    }

    connections.forEach((socket) => {
      socket.on('message:new', () => events.messages++)
      socket.on('user-typing', () => events.typing++)
      socket.on('notification:new', () => events.notifications++)
      socket.on('feed:update', () => events.posts++)
    })

    const startTime = Date.now()

    // Simulate all activity types
    const messageInterval = setInterval(() => {
      const userId = Math.floor(Math.random() * userCount)
      connections[userId].emit('message:send', {
        conversationId: `conv-${userId}`,
        content: `Message at ${Date.now()}`,
        userId: `peak-${userId}`,
      })
    }, 100)

    const typingInterval = setInterval(() => {
      const userId = Math.floor(Math.random() * userCount)
      connections[userId].emit('typing', {
        conversationId: `conv-${userId}`,
        userId: `peak-${userId}`,
        userName: `Peak User ${userId}`,
      })
    }, 200)

    const notificationInterval = setInterval(() => {
      const userId = Math.floor(Math.random() * userCount)
      connections[userId].emit('notification:send', {
        userId: `peak-${userId}`,
        type: 'test',
        title: 'Test Notification',
        message: 'Peak load test',
      })
    }, 300)

    const postInterval = setInterval(() => {
      const userId = Math.floor(Math.random() * userCount)
      connections[userId].emit('post:created', {
        content: `Peak test post from user ${userId}`,
        authorId: `peak-${userId}`,
      })
    }, 500)

    // Let it run
    await new Promise((resolve) => setTimeout(resolve, testDuration))

    clearInterval(messageInterval)
    clearInterval(typingInterval)
    clearInterval(notificationInterval)
    clearInterval(postInterval)

    const elapsed = Date.now() - startTime

    console.log(`✅ Peak load test completed in ${elapsed}ms:`)
    console.log(`  - Messages: ${events.messages}`)
    console.log(`  - Typing events: ${events.typing}`)
    console.log(`  - Notifications: ${events.notifications}`)
    console.log(`  - Posts: ${events.posts}`)
    console.log(`  - Total events: ${Object.values(events).reduce((a, b) => a + b, 0)}`)

    // Should have processed events
    expect(Object.values(events).reduce((a, b) => a + b, 0)).toBeGreaterThan(0)
  }, 20000)
})
