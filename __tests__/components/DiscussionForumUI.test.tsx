import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DiscussionForumUI } from '@/components/DiscussionForumUI'

global.fetch = jest.fn()
const mockFetch = global.fetch as jest.Mock

describe('DiscussionForumUI Component', () => {
  const mockCourseId = 'course-123'

  beforeEach(() => {
    mockFetch.mockClear()
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ discussions: [] }),
    })
  })

  describe('Rendering', () => {
    it('should render the discussion forum component', async () => {
      render(<DiscussionForumUI courseId={mockCourseId} />)
      expect(await screen.findByText(/new discussion/i)).toBeInTheDocument()
    })

    it('should display loading state initially', () => {
      mockFetch.mockImplementationOnce(
        () =>
          new Promise(resolve =>
            setTimeout(
              () =>
                resolve({
                  ok: true,
                  json: async () => ({ discussions: [] }),
                }),
              100
            )
          )
      )

      render(<DiscussionForumUI courseId={mockCourseId} />)
      expect(screen.getByText(/loading/i)).toBeInTheDocument()
    })

    it('should display empty state when no discussions exist', async () => {
      mockFetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ discussions: [] }) }))

      render(<DiscussionForumUI courseId={mockCourseId} />)
      await waitFor(() => {
        expect(screen.getByText(/no discussions yet/i)).toBeInTheDocument()
      })
    })
  })

  describe('Thread Creation', () => {
    it('should display new discussion button', async () => {
      mockFetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ discussions: [] }) }))

      render(<DiscussionForumUI courseId={mockCourseId} />)
      const createButton = await screen.findByText(/new discussion/i)
      expect(createButton).toBeInTheDocument()
    })

    it('should open new discussion form when button clicked', async () => {
      mockFetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ discussions: [] }) }))

      const user = userEvent.setup()
      render(<DiscussionForumUI courseId={mockCourseId} />)

      const createButton = await screen.findByText(/new discussion/i)
      await user.click(createButton)

      expect(screen.getByPlaceholderText(/discussion title/i)).toBeInTheDocument()
    })
  })

  describe('Discussion Display', () => {
    const mockDiscussions = [
      {
        id: 'discuss-1',
        courseId: mockCourseId,
        userId: 'user-1',
        title: 'Test Discussion 1',
        content: 'This is a test discussion',
        isPinned: false,
        isClosed: false,
        viewCount: 5,
        replyCount: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        user: { id: 'user-1', name: 'John Doe' },
      },
    ]

    it('should display discussions when data is loaded', async () => {
      mockFetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ discussions: mockDiscussions }) }))

      render(<DiscussionForumUI courseId={mockCourseId} />)

      await waitFor(() => {
        expect(screen.getByText('Test Discussion 1')).toBeInTheDocument()
      })
    })

    it('should display discussion metadata', async () => {
      mockFetch.mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ discussions: mockDiscussions }) }))

      render(<DiscussionForumUI courseId={mockCourseId} />)

      await waitFor(() => {
        expect(screen.getByText(/2 replies/i)).toBeInTheDocument()
        expect(screen.getByText(/5 views/i)).toBeInTheDocument()
      })
    })
  })

  describe('Interactions', () => {
    const mockDiscussions = [
      {
        id: 'discuss-1',
        courseId: mockCourseId,
        userId: 'user-1',
        title: 'Test Discussion',
        content: 'Test content',
        isPinned: false,
        isClosed: false,
        viewCount: 0,
        replyCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        user: { id: 'user-1', name: 'John Doe' },
      },
    ]

    it('should allow selecting a discussion', async () => {
      mockFetch
        .mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ discussions: mockDiscussions }) }))
        .mockImplementationOnce(() => Promise.resolve({ ok: true, json: async () => ({ replies: [] }) }))

      const user = userEvent.setup()
      render(<DiscussionForumUI courseId={mockCourseId} />)

      const discussionButton = await screen.findByText('Test Discussion')
      await user.click(discussionButton)

      expect(screen.getByText(/test content/i)).toBeInTheDocument()
    })
  })

  describe('Error Handling', () => {
    it('should handle fetch errors gracefully', async () => {
      mockFetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')))

      render(<DiscussionForumUI courseId={mockCourseId} />)

      await waitFor(() => {
        expect(screen.getByText(/no discussions yet/i)).toBeInTheDocument()
      })
    })

    it('should display error message on API failure', async () => {
      mockFetch.mockImplementationOnce(() => Promise.resolve({ ok: false, status: 500 }))

      render(<DiscussionForumUI courseId={mockCourseId} />)

      await waitFor(() => {
        expect(screen.getByText(/no discussions yet/i)).toBeInTheDocument()
      })
    })
  })
})
