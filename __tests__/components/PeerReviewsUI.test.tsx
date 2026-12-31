import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PeerReviewsUI } from '@/components/PeerReviewsUI'

global.fetch = jest.fn()
const mockFetch = global.fetch as jest.Mock

describe('PeerReviewsUI Component', () => {
  const mockCourseId = 'course-123'

  beforeEach(() => {
    mockFetch.mockClear()
  })

  describe('Rendering', () => {
    it('should render peer reviews component', () => {
      render(<PeerReviewsUI courseId={mockCourseId} />)
      expect(screen.getByText(/peer review assignments/i)).toBeInTheDocument()
    })

    it('should display assignments tab', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({ assignments: [] })
        })
      )
      
      render(<PeerReviewsUI courseId={mockCourseId} />)
      const assignmentsHeading = await screen.findByText('Peer Review Assignments')
      expect(assignmentsHeading).toBeInTheDocument()
    })
  })

  describe('Assignment Display', () => {
    const mockAssignments = [
      {
        id: 'assign-1',
        title: 'Research Paper',
        description: 'Write a research paper',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxScore: 100,
        peerReviewCount: 3,
        rubric: [
          { criteria: 'Content', maxPoints: 40, description: 'Quality of content' },
          { criteria: 'Structure', maxPoints: 30, description: 'Document structure' },
          { criteria: 'Writing', maxPoints: 30, description: 'Writing quality' }
        ]
      }
    ]

    it('should display assignments when loaded', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({ assignments: mockAssignments })
        })
      )
      
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      await waitFor(() => {
        expect(screen.getByText('Research Paper')).toBeInTheDocument()
        expect(screen.getByText(/3 peer reviews required/i)).toBeInTheDocument()
      })
    })

    it('should display tabs when assignment is selected', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({ assignments: mockAssignments })
        })
      )
      
      const user = userEvent.setup()
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      // Wait for assignment to appear and click it
      const assignment = await screen.findByText('Research Paper')
      await user.click(assignment)
      
      // Now the tabs should appear
      await waitFor(() => {
        expect(screen.getByText(/my submission/i)).toBeInTheDocument()
        expect(screen.getByText(/review others/i)).toBeInTheDocument()
        expect(screen.getByText(/my feedback/i)).toBeInTheDocument()
      })
    })
  })

  describe('Submission Management', () => {
    it('should show tabs after selecting assignment', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({
            assignments: [
              {
                id: 'assign-1',
                title: 'Paper',
                description: 'Submit your paper',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                maxScore: 100,
                peerReviewCount: 3,
                rubric: []
              }
            ]
          })
        })
      )
      
      const user = userEvent.setup()
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      // Click assignment to select it
      const assignment = await screen.findByText('Paper')
      await user.click(assignment)
      
      // Tabs should now be visible
      await waitFor(() => {
        expect(screen.getByText(/my submission/i)).toBeInTheDocument()
      })
    })

    it('should open submission form', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({
            assignments: [
              {
                id: 'assign-1',
                title: 'Paper',
                description: 'Submit your paper',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                maxScore: 100,
                peerReviewCount: 3,
                rubric: []
              }
            ]
          })
        })
      )
      
      const user = userEvent.setup()
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      // Select the assignment first
      const assignment = await screen.findByText('Paper')
      await user.click(assignment)
      
      // Then click the My Submission tab
      const submitButton = await screen.findByText(/my submission/i)
      await user.click(submitButton)
      
      expect(screen.getByPlaceholderText(/enter your submission here/i)).toBeInTheDocument()
    })
  })

  describe('Peer Review Process', () => {
    it('should display peer review count', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({
            assignments: [
              {
                id: 'assign-1',
                title: 'Paper',
                description: 'Submit your paper',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                maxScore: 100,
                peerReviewCount: 3,
                rubric: []
              }
            ]
          })
        })
      )
      
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      await waitFor(() => {
        expect(screen.getByText(/3 peer reviews required/i)).toBeInTheDocument()
      })
    })

    it('should display review tabs when assignment selected', async () => {
      mockFetch.mockImplementationOnce(() => 
        Promise.resolve({
          ok: true,
          json: async () => ({
            assignments: [
              {
                id: 'assign-1',
                title: 'Paper',
                description: 'Submit your paper',
                dueDate: new Date().toISOString(),
                maxScore: 100,
                peerReviewCount: 3,
                rubric: []
              }
            ]
          })
        })
      )
      
      const user = userEvent.setup()
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      // Click the assignment to select it
      const assignment = await screen.findByText('Paper')
      await user.click(assignment)
      
      await waitFor(() => {
        expect(screen.getByText(/my submission/i)).toBeInTheDocument()
        expect(screen.getByText(/review others/i)).toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle fetch errors gracefully', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation()
      mockFetch.mockImplementationOnce(() => 
        Promise.reject(new Error('Network error'))
      )
      
      render(<PeerReviewsUI courseId={mockCourseId} />)
      
      await waitFor(() => {
        expect(screen.getByText(/no peer review assignments yet/i)).toBeInTheDocument()
      })
      
      consoleError.mockRestore()
    })
  })
})
