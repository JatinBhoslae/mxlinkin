import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MessagingComponent } from '@/components/MessagingComponent'
import { useMessaging } from '@/hooks/useSocket'

// Mock the useSocket hook
jest.mock('@/hooks/useSocket', () => ({
  useMessaging: jest.fn(),
}))

describe('MessagingComponent', () => {
  let mockMessaging: any

  beforeEach(() => {
    mockMessaging = {
      sendMessage: jest.fn(),
      subscribeToMessages: jest.fn(() => jest.fn()), // Return unsubscribe function
      markMessageAsRead: jest.fn(),
      sendTypingIndicator: jest.fn(),
      stopTypingIndicator: jest.fn(),
    }

    jest.mocked(useMessaging).mockReturnValue(mockMessaging)
  })

  it('should render messaging component', () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    expect(screen.getByPlaceholderText(/type a message/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument()
  })

  it('should subscribe to messages on mount', () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    expect(mockMessaging.subscribeToMessages).toHaveBeenCalledWith(
      'conv-123',
      expect.any(Function)
    )
  })

  it('should display messages', async () => {
    const { rerender } = render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    // Get the message callback
    const messageCallback = mockMessaging.subscribeToMessages.mock.calls[0][1]

    // Simulate receiving a message
    const newMessage = {
      id: 'msg-1',
      content: 'Hello there!',
      senderId: 'user-456',
      senderName: 'Other User',
      timestamp: new Date(),
      read: false,
    }

    messageCallback(newMessage)
    rerender(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Hello there!')).toBeInTheDocument()
    })
  })

  it('should send message on button click', async () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const input = screen.getByPlaceholderText(/type a message/i)
    const sendButton = screen.getByRole('button', { name: /send/i })

    fireEvent.change(input, { target: { value: 'Hello world!' } })
    fireEvent.click(sendButton)

    expect(mockMessaging.sendMessage).toHaveBeenCalledWith(
      'conv-123',
      'Hello world!',
      'user-123'
    )
    expect(input).toHaveValue('')
  })

  it('should send message on Enter key', async () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const input = screen.getByPlaceholderText(/type a message/i)

    fireEvent.change(input, { target: { value: 'Test message' } })
    fireEvent.keyPress(input, { key: 'Enter', code: 13, charCode: 13 })

    expect(mockMessaging.sendMessage).toHaveBeenCalledWith(
      'conv-123',
      'Test message',
      'user-123'
    )
  })

  it('should not send empty message', () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const sendButton = screen.getByRole('button', { name: /send/i })
    fireEvent.click(sendButton)

    expect(mockMessaging.sendMessage).not.toHaveBeenCalled()
  })

  it('should send typing indicator while typing', async () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const input = screen.getByPlaceholderText(/type a message/i)

    fireEvent.change(input, { target: { value: 'H' } })

    await waitFor(() => {
      expect(mockMessaging.sendTypingIndicator).toHaveBeenCalledWith(
        'conv-123',
        'user-123',
        'Test User'
      )
    })
  })

  it('should clear input after sending message', async () => {
    render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const input = screen.getByPlaceholderText(/type a message/i) as HTMLInputElement
    const sendButton = screen.getByRole('button', { name: /send/i })

    fireEvent.change(input, { target: { value: 'Test message' } })
    fireEvent.click(sendButton)

    await waitFor(() => {
      expect(input.value).toBe('')
    })
  })

  it('should display sender name for messages', async () => {
    const { rerender } = render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const messageCallback = mockMessaging.subscribeToMessages.mock.calls[0][1]

    const newMessage = {
      id: 'msg-1',
      content: 'Hello there!',
      senderId: 'user-456',
      senderName: 'Other User',
      timestamp: new Date(),
      read: false,
    }

    messageCallback(newMessage)
    rerender(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Other User')).toBeInTheDocument()
    })
  })

  it('should mark received messages as read', async () => {
    const { rerender } = render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const messageCallback = mockMessaging.subscribeToMessages.mock.calls[0][1]

    const newMessage = {
      id: 'msg-1',
      content: 'Hello there!',
      senderId: 'user-456',
      senderName: 'Other User',
      timestamp: new Date(),
      read: false,
    }

    messageCallback(newMessage)
    rerender(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    // From another user, should mark as read
    expect(mockMessaging.markMessageAsRead).toHaveBeenCalledWith('msg-1', 'user-123')
  })

  it('should not mark own messages as read', async () => {
    mockMessaging.markMessageAsRead.mockClear()

    const { rerender } = render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const messageCallback = mockMessaging.subscribeToMessages.mock.calls[0][1]

    const ownMessage = {
      id: 'msg-1',
      content: 'My message',
      senderId: 'user-123',
      senderName: 'Test User',
      timestamp: new Date(),
      read: true,
    }

    messageCallback(ownMessage)
    rerender(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    // Own message should not trigger markAsRead
    expect(mockMessaging.markMessageAsRead).not.toHaveBeenCalled()
  })

  it('should display read status indicator', async () => {
    const { rerender } = render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    const messageCallback = mockMessaging.subscribeToMessages.mock.calls[0][1]

    const readMessage = {
      id: 'msg-1',
      content: 'Message',
      senderId: 'user-123',
      senderName: 'Test User',
      timestamp: new Date(),
      read: true,
    }

    messageCallback(readMessage)
    rerender(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/✓ Read/i)).toBeInTheDocument()
    })
  })

  it('should unsubscribe on unmount', () => {
    const unsubscribe = jest.fn()
    mockMessaging.subscribeToMessages.mockReturnValue(unsubscribe)

    const { unmount } = render(
      <MessagingComponent
        conversationId="conv-123"
        userId="user-123"
        userName="Test User"
      />
    )

    unmount()

    expect(unsubscribe).toHaveBeenCalled()
  })
})
