import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CompanyReviewsUI } from '@/components/CompanyReviewsUI'

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'qa-reviewer' } }, status: 'authenticated' }),
}))

jest.setTimeout(15_000)

global.fetch = jest.fn()
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

describe('CompanyReviewsUI Component', () => {
  const mockCompanyId = 'company-123'
  const baseStats = {
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: [
      { rating: 5, count: 0, percentage: 0 },
      { rating: 4, count: 0, percentage: 0 },
      { rating: 3, count: 0, percentage: 0 },
      { rating: 2, count: 0, percentage: 0 },
      { rating: 1, count: 0, percentage: 0 },
    ],
    categoryAverages: {
      compensation: 0,
      workLife: 0,
      culture: 0,
      management: 0,
      benefits: 0,
    },
  }

  beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ reviews: [], stats: null }),
    } as Response)
  })

  describe('Rendering', () => {
    it('should render company reviews component', async () => {
      render(<CompanyReviewsUI companyId={mockCompanyId} />)
      expect(await screen.findByRole('button', { name: /write a review/i })).toBeInTheDocument()
    })

    it('should display ratings overview', async () => {
      mockFetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: async () => ({
            reviews: [],
            averageRating: 4.5,
            total: 100,
            stats: {
              ...baseStats,
              averageRating: 4.5,
              totalReviews: 100,
              ratingBreakdown: [
                { rating: 5, count: 60, percentage: 60 },
                { rating: 4, count: 30, percentage: 30 },
                { rating: 3, count: 10, percentage: 10 },
                { rating: 2, count: 0, percentage: 0 },
                { rating: 1, count: 0, percentage: 0 },
              ],
              categoryAverages: {
                compensation: 4.2,
                workLife: 4.1,
                culture: 4.8,
                management: 4.0,
                benefits: 4.0,
              },
            },
          }),
        } as Response)
      )

      render(<CompanyReviewsUI companyId={mockCompanyId} />)

      await waitFor(() => {
        expect(screen.getByText(/4.5/)).toBeInTheDocument()
        expect(screen.getByText(/100 reviews/i)).toBeInTheDocument()
      })
    })
  })

  describe('Review Display', () => {
    const mockReviews = [
      {
        id: 'review-1',
        companyId: mockCompanyId,
        userId: 'user-1',
        rating: 5,
        title: 'Great Company',
        pros: 'Good benefits, nice culture',
        cons: 'Long hours sometimes',
        advice: '',
        position: 'Engineer',
        employment: 'CURRENT',
        isAnonymous: false,
        cultureRating: 5,
        benefitsRating: 5,
        workLifeRating: 4,
        managementRating: 4,
        compensationRating: 4,
        helpfulCount: 15,
        notHelpfulCount: 2,
        createdAt: new Date().toISOString(),
        user: { name: 'Jane Doe' },
      },
    ]

    it('should display reviews when loaded', async () => {
      mockFetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: async () => ({
            reviews: mockReviews,
            stats: { ...baseStats, averageRating: 5, totalReviews: 1 },
          }),
        } as Response)
      )

      render(<CompanyReviewsUI companyId={mockCompanyId} />)

      await waitFor(() => {
        expect(screen.getByText('Great Company')).toBeInTheDocument()
        expect(screen.getByText(/Good benefits/i)).toBeInTheDocument()
      })
    })

    it('should show helpful count for reviews', async () => {
      mockFetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          json: async () => ({
            reviews: mockReviews,
            stats: { ...baseStats, averageRating: 5, totalReviews: 1 },
          }),
        } as Response)
      )

      render(<CompanyReviewsUI companyId={mockCompanyId} />)

      await waitFor(() => {
        expect(screen.getByText(/Helpful \(15\)/i)).toBeInTheDocument()
      })
    })
  })

  describe('Review Form', () => {
    it('should display write review button', async () => {
      render(<CompanyReviewsUI companyId={mockCompanyId} />)
      const writeButton = await screen.findByText(/write a review/i)
      expect(writeButton).toBeInTheDocument()
    })

    it('should open review form on button click', async () => {
      const user = userEvent.setup()
      render(<CompanyReviewsUI companyId={mockCompanyId} />)

      const writeButton = await screen.findByText(/write a review/i)
      await user.click(writeButton)

      expect(screen.getByPlaceholderText(/great place to work/i)).toBeInTheDocument()
    })

    it('should allow form submission', async () => {
      mockFetch
        .mockImplementationOnce(() =>
          Promise.resolve({
            ok: true,
            json: async () => ({ reviews: [], stats: { ...baseStats } }),
          } as Response)
        )
        .mockImplementationOnce(() =>
          Promise.resolve({ ok: true, json: async () => ({ id: 'new-review' }) } as Response)
        )

      const user = userEvent.setup()
      render(<CompanyReviewsUI companyId={mockCompanyId} />)

      const writeButton = await screen.findByText(/write a review/i)
      await user.click(writeButton)

      await user.type(screen.getByPlaceholderText(/great place to work/i), 'Excellent Workplace')
      await user.type(screen.getByPlaceholderText(/software engineer/i), 'Engineer')
      await user.type(screen.getByPlaceholderText(/best things about working here/i), 'Great culture')
      await user.type(screen.getByPlaceholderText(/what could be improved/i), 'More flexibility')

      await user.click(screen.getByText(/submit review/i))

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('/reviews'), expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Excellent Workplace'),
        }))
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      mockFetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')))

      render(<CompanyReviewsUI companyId={mockCompanyId} />)

      await waitFor(() => {
        expect(screen.getByText(/no reviews yet/i)).toBeInTheDocument()
      })
    })
  })
})
