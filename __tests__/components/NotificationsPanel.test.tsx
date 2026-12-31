import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { NotificationsPanel } from '@/components/NotificationsPanel'
import { useNotifications } from '@/hooks/useSocket'

// Mock the useSocket hook
jest.mock('@/hooks/useSocket', () => ({
  useNotifications: jest.fn(),
}))

describe('NotificationsPanel', () => {
  let mockNotifications: any

  beforeEach(() => {
    mockNotifications = {
      subscribeToNotifications: jest.fn(() => jest.fn()),
      sendNotification: jest.fn(),
      markNotificationAsRead: jest.fn(),
    }

    jest.mocked(useNotifications).mockReturnValue(mockNotifications)
  })

  it('should render notifications panel', () => {
    render(<NotificationsPanel />)

    expect(screen.getByText(/Notifications/)).toBeInTheDocument()
    expect(screen.getByText(/No notifications yet/)).toBeInTheDocument()
  })

  it('should subscribe to notifications on mount', () => {
    render(<NotificationsPanel />)

    expect(mockNotifications.subscribeToNotifications).toHaveBeenCalledWith(
      expect.any(Function)
    )
  })

  it('should display notifications', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    const notification = {
      id: 'notif-1',
      type: 'mention',
      title: 'You were mentioned',
      message: 'John mentioned you in a post',
      read: false,
      timestamp: new Date(),
    }

    notificationCallback(notification)
    rerender(<NotificationsPanel />)

    await waitFor(() => {
      expect(screen.getByText('You were mentioned')).toBeInTheDocument()
      expect(screen.getByText('John mentioned you in a post')).toBeInTheDocument()
    })
  })

  it('should display unread count', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    notificationCallback({
      id: 'notif-1',
      type: 'mention',
      title: 'Notification 1',
      message: 'Test message 1',
      read: false,
      timestamp: new Date(),
    })

    notificationCallback({
      id: 'notif-2',
      type: 'like',
      title: 'Notification 2',
      message: 'Test message 2',
      read: false,
      timestamp: new Date(),
    })

    rerender(<NotificationsPanel />)

    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument()
    })
  })

  it('should mark notification as read when clicked', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    notificationCallback({
      id: 'notif-1',
      type: 'mention',
      title: 'You were mentioned',
      message: 'John mentioned you in a post',
      read: false,
      timestamp: new Date(),
    })

    rerender(<NotificationsPanel />)

    await waitFor(() => {
      const notification = screen.getByText('You were mentioned').closest('div')
      if (notification) {
        fireEvent.click(notification)
      }
    })

    expect(mockNotifications.markNotificationAsRead).toHaveBeenCalledWith('notif-1')
  })

  it('should display correct icon for notification type', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    const notifications = [
      { id: 'notif-1', type: 'mention', title: 'Mention', message: 'Test', read: false, timestamp: new Date() },
      { id: 'notif-2', type: 'like', title: 'Like', message: 'Test', read: false, timestamp: new Date() },
      { id: 'notif-3', type: 'comment', title: 'Comment', message: 'Test', read: false, timestamp: new Date() },
      { id: 'notif-4', type: 'connection', title: 'Connection', message: 'Test', read: false, timestamp: new Date() },
    ]

    notifications.forEach((notif) => notificationCallback(notif))
    rerender(<NotificationsPanel />)

    // Icons should be displayed (emoji or text)
    expect(screen.getByText('🔔')).toBeInTheDocument() // mention
    expect(screen.getByText('❤️')).toBeInTheDocument() // like
    expect(screen.getByText('💬')).toBeInTheDocument() // comment
    expect(screen.getByText('👥')).toBeInTheDocument() // connection
  })

  it('should display read indicator for unread notifications', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    notificationCallback({
      id: 'notif-1',
      type: 'mention',
      title: 'You were mentioned',
      message: 'Test',
      read: false,
      timestamp: new Date(),
    })

    rerender(<NotificationsPanel />)

    await waitFor(() => {
      // Unread notifications should show a blue dot
      const dot = document.querySelector('.bg-blue-500.rounded-full')
      expect(dot).toBeTruthy()
    })
  })

  it('should not display clear button when no notifications', () => {
    render(<NotificationsPanel />)

    const clearButton = screen.queryByText('Clear All')
    expect(clearButton).not.toBeInTheDocument()
  })

  it('should display clear button when notifications exist', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    notificationCallback({
      id: 'notif-1',
      type: 'mention',
      title: 'Notification',
      message: 'Test',
      read: false,
      timestamp: new Date(),
    })

    rerender(<NotificationsPanel />)

    await waitFor(() => {
      expect(screen.getByText('Clear All')).toBeInTheDocument()
    })
  })

  it('should update unread count after marking as read', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    notificationCallback({
      id: 'notif-1',
      type: 'mention',
      title: 'Notification 1',
      message: 'Test',
      read: false,
      timestamp: new Date(),
    })

    notificationCallback({
      id: 'notif-2',
      type: 'like',
      title: 'Notification 2',
      message: 'Test',
      read: false,
      timestamp: new Date(),
    })

    rerender(<NotificationsPanel />)

    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument()
    })

    // Mark one as read
    const notification = screen.getByText('Notification 1').closest('div')
    if (notification) {
      fireEvent.click(notification)
    }

    rerender(<NotificationsPanel />)

    // Count should now be 1
    await waitFor(() => {
      const countElements = screen.getAllByText('1')
      expect(countElements.length > 0).toBe(true)
    })
  })

  it('should display timestamp for each notification', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    const now = new Date()
    notificationCallback({
      id: 'notif-1',
      type: 'mention',
      title: 'Notification',
      message: 'Test',
      read: false,
      timestamp: now,
    })

    rerender(<NotificationsPanel />)

    // Should display some time-related text
    await waitFor(() => {
      const timeElements = screen.getAllByText(/\d{1,2}:\d{2}/)
      expect(timeElements.length > 0).toBe(true)
    })
  })

  it('should unsubscribe on unmount', () => {
    const unsubscribe = jest.fn()
    mockNotifications.subscribeToNotifications.mockReturnValue(unsubscribe)

    const { unmount } = render(<NotificationsPanel />)

    unmount()

    expect(unsubscribe).toHaveBeenCalled()
  })

  it('should handle multiple notifications correctly', async () => {
    const { rerender } = render(<NotificationsPanel />)

    const notificationCallback = mockNotifications.subscribeToNotifications.mock.calls[0][0]

    const notifications = Array.from({ length: 5 }, (_, i) => ({
      id: `notif-${i}`,
      type: 'mention',
      title: `Notification ${i}`,
      message: `Message ${i}`,
      read: false,
      timestamp: new Date(),
    }))

    notifications.forEach((notif) => notificationCallback(notif))
    rerender(<NotificationsPanel />)

    await waitFor(() => {
      expect(screen.getByText('5')).toBeInTheDocument()
      notifications.forEach((notif) => {
        expect(screen.getByText(`Notification ${notif.id.split('-')[1]}`)).toBeInTheDocument()
      })
    })
  })
})
