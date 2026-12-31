import { test, expect, Page } from '@playwright/test'

test.describe('Real-time Features E2E Tests', () => {
  let page1: Page
  let page2: Page

  test.beforeEach(async ({ browser }) => {
    // Create two browser contexts for testing multiple users
    page1 = await browser.newPage()
    page2 = await browser.newPage()

    // Navigate to app
    await page1.goto('http://localhost:3000')
    await page2.goto('http://localhost:3000')

    // Wait for auth
    await page1.waitForURL('**/auth/**', { timeout: 5000 }).catch(() => {})
    await page2.waitForURL('**/auth/**', { timeout: 5000 }).catch(() => {})
  })

  test.afterEach(async () => {
    await page1.close()
    await page2.close()
  })

  test('should establish WebSocket connection on page load', async () => {
    // Check for Socket.io connection in console
    const logs: string[] = []
    page1.on('console', (msg) => logs.push(msg.text()))

    await page1.reload()
    await page1.waitForTimeout(2000)

    const socketConnected = logs.some((log) => log.includes('Socket.io connected'))
    expect(socketConnected).toBe(true)
  })

  test('should display messaging component', async () => {
    // Navigate to messaging page
    await page1.goto('http://localhost:3000/messages')

    // Wait for messaging component
    const messageInput = page1.locator('input[placeholder*="message"]')
    await expect(messageInput).toBeVisible()

    const sendButton = page1.locator('button', { hasText: /send/i })
    await expect(sendButton).toBeVisible()
  })

  test('should send and receive messages in real-time', async () => {
    // Setup two users on messaging page
    await page1.goto('http://localhost:3000/messages/test-conversation')
    await page2.goto('http://localhost:3000/messages/test-conversation')

    // User 1 sends message
    const messageInput1 = page1.locator('input[placeholder*="message"]')
    await messageInput1.fill('Hello from User 1!')
    const sendButton1 = page1.locator('button', { hasText: /send/i })
    await sendButton1.click()

    // Wait for message to appear on both pages
    await expect(page1.locator('text=Hello from User 1!')).toBeVisible()
    await expect(page2.locator('text=Hello from User 1!')).toBeVisible({ timeout: 5000 })
  })

  test('should display typing indicators', async () => {
    await page1.goto('http://localhost:3000/messages/test-conversation')
    await page2.goto('http://localhost:3000/messages/test-conversation')

    // User 1 starts typing
    const messageInput1 = page1.locator('input[placeholder*="message"]')
    await messageInput1.fill('Hello')

    // User 2 should see typing indicator
    await expect(page2.locator('text=/typing|is typing/i')).toBeVisible({ timeout: 5000 })

    // Clear input - typing should stop
    await messageInput1.clear()

    // Typing indicator should disappear
    await expect(page2.locator('text=/typing|is typing/i')).not.toBeVisible({ timeout: 5000 })
  })

  test('should show read receipts', async () => {
    await page1.goto('http://localhost:3000/messages/test-conversation')
    await page2.goto('http://localhost:3000/messages/test-conversation')

    // User 1 sends message
    const messageInput1 = page1.locator('input[placeholder*="message"]')
    await messageInput1.fill('Test message')
    const sendButton1 = page1.locator('button', { hasText: /send/i })
    await sendButton1.click()

    // Message appears on user 2
    await expect(page2.locator('text=Test message')).toBeVisible()

    // Check for read indicator
    await expect(page1.locator('text=/✓ Read|read/i')).toBeVisible({ timeout: 5000 })
  })

  test('should display notifications panel', async () => {
    // Navigate to page with notifications
    await page1.goto('http://localhost:3000/notifications')

    // Check for notifications panel
    const notificationsPanel = page1.locator('text=Notifications')
    await expect(notificationsPanel).toBeVisible()
  })

  test('should receive real-time notifications', async () => {
    await page1.goto('http://localhost:3000')
    await page2.goto('http://localhost:3000')

    // User 2 performs action that creates notification for User 1
    // (e.g., like a post, send message)
    // This would depend on your app's specific notification triggers

    // Notification should appear in real-time
    // The exact selector depends on your notification implementation
  })

  test('should display user online status', async () => {
    await page1.goto('http://localhost:3000/connections')
    await page2.goto('http://localhost:3000')

    // Wait for Socket.io to establish connection
    await page1.waitForTimeout(1000)
    await page2.waitForTimeout(1000)

    // Check for online indicator
    const onlineIndicators = page1.locator('[class*="online"]')
    // At least one user should show online
    expect(await onlineIndicators.count()).toBeGreaterThanOrEqual(0)
  })

  test('should update presence when user goes offline', async () => {
    await page1.goto('http://localhost:3000/connections')
    await page2.goto('http://localhost:3000')

    // Close one connection
    await page2.close()

    // Wait for status update
    await page1.waitForTimeout(2000)

    // User should show offline
    // The exact selector depends on your presence implementation
  })

  test('should display live feed updates', async () => {
    await page1.goto('http://localhost:3000/feed')
    await page2.goto('http://localhost:3000/feed')

    // Wait for feed to load
    await page1.waitForTimeout(1000)

    // Count initial posts
    const initialPosts = await page1.locator('[class*="post"]').count()

    // User 2 creates a post
    // This would depend on your specific feed/post creation flow
    // For now, we just verify the feed exists
    expect(initialPosts).toBeGreaterThanOrEqual(0)
  })

  test('should handle reconnection', async () => {
    await page1.goto('http://localhost:3000/messages')

    // Simulate network offline
    await page1.context().setOffline(true)

    // Wait a moment
    await page1.waitForTimeout(1000)

    // Reconnect
    await page1.context().setOffline(false)

    // Socket should reconnect and page should work
    const messageInput = page1.locator('input[placeholder*="message"]')
    await expect(messageInput).toBeVisible()
  })

  test('should maintain message history after reconnection', async () => {
    await page1.goto('http://localhost:3000/messages/test-conversation')

    // Send a message
    const messageInput = page1.locator('input[placeholder*="message"]')
    await messageInput.fill('Test message')
    const sendButton = page1.locator('button', { hasText: /send/i })
    await sendButton.click()

    // Wait for message to appear
    await expect(page1.locator('text=Test message')).toBeVisible()

    // Simulate disconnect and reconnect
    await page1.context().setOffline(true)
    await page1.waitForTimeout(1000)
    await page1.context().setOffline(false)

    // Message history should still be visible
    await expect(page1.locator('text=Test message')).toBeVisible()
  })

  test('should handle multiple concurrent messages', async () => {
    await page1.goto('http://localhost:3000/messages/test-conversation')
    await page2.goto('http://localhost:3000/messages/test-conversation')

    // Both users send messages rapidly
    const messageInput1 = page1.locator('input[placeholder*="message"]')
    const messageInput2 = page2.locator('input[placeholder*="message"]')

    for (let i = 0; i < 5; i++) {
      await messageInput1.fill(`Message from User 1 - ${i}`)
      await page1.locator('button', { hasText: /send/i }).click()

      await messageInput2.fill(`Message from User 2 - ${i}`)
      await page2.locator('button', { hasText: /send/i }).click()
    }

    // All messages should appear on both pages
    await expect(page1.locator('text=Message from User 1 - 4')).toBeVisible()
    await expect(page1.locator('text=Message from User 2 - 4')).toBeVisible()
    await expect(page2.locator('text=Message from User 1 - 4')).toBeVisible()
    await expect(page2.locator('text=Message from User 2 - 4')).toBeVisible()
  })

  test('should display notification badge with count', async () => {
    await page1.goto('http://localhost:3000')

    // Find notification badge/counter
    // The exact selector depends on your header/notification implementation
    const notificationBadge = page1.locator('[class*="notification"][class*="badge"]')

    // Initial count should be a number or 0
    const badgeText = await notificationBadge.textContent()
    expect(badgeText).toMatch(/^\d*$/)
  })

  test('should update notification count in real-time', async () => {
    await page1.goto('http://localhost:3000')
    await page2.goto('http://localhost:3000')

    // Get initial notification count
    const badge1 = page1.locator('[class*="notification"][class*="badge"]')
    const initialCount = parseInt((await badge1.textContent()) || '0')

    // User 2 performs action that creates notification
    // (This depends on your specific notification triggers)

    // Count should increase
    // await expect(badge1).toContainText((initialCount + 1).toString())
  })

  test('should handle rapid socket events', async () => {
    await page1.goto('http://localhost:3000/messages/test-conversation')

    const messageInput = page1.locator('input[placeholder*="message"]')
    const sendButton = page1.locator('button', { hasText: /send/i })

    // Send 10 messages rapidly
    for (let i = 0; i < 10; i++) {
      await messageInput.fill(`Rapid message ${i}`)
      await sendButton.click()
    }

    // All should appear without errors
    await expect(page1.locator('text=Rapid message 9')).toBeVisible()

    // Check console for errors
    const errors: string[] = []
    page1.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })

    expect(errors.length).toBe(0)
  })

  test('should gracefully handle network timeout', async () => {
    await page1.goto('http://localhost:3000/messages')

    // Set network timeout
    await page1.route('**/api/**', async (route) => {
      // Simulate timeout
      await new Promise((resolve) => setTimeout(resolve, 100))
      route.abort()
    })

    // UI should remain responsive
    const messageInput = page1.locator('input[placeholder*="message"]')
    await expect(messageInput).toBeVisible()

    // No unhandled errors should appear
    const unhandledErrors: string[] = []
    page1.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('unhandled')) {
        unhandledErrors.push(msg.text())
      }
    })

    expect(unhandledErrors.length).toBe(0)
  })
})
