import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PostCard } from '@/components/PostCard'

const mockFetch = jest.fn()
global.fetch = mockFetch

const comment = {
  id: 'comment-1',
  content: 'A comment',
  createdAt: new Date().toISOString(),
  author: { id: 'commenter-1', name: 'Commenter', image: null },
  likeCount: 1,
  dislikeCount: 0,
  repostCount: 0,
  likedByMe: true,
  dislikedByMe: false,
  repostedByMe: false,
  replies: [],
}

const fetchResponse = (data: unknown) => ({
  ok: true,
  json: async () => data,
})

describe('PostCard comment actions', () => {
  beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input)

      if (url.endsWith('/save')) {
        return Promise.resolve(fetchResponse({ isSaved: false }))
      }
      if (url.endsWith('/share')) {
        return Promise.resolve(fetchResponse({ shareCount: 0, isShared: false }))
      }
      if (url.endsWith('/comments')) {
        return Promise.resolve(fetchResponse([comment]))
      }
      if (url.endsWith('/actions')) {
        return Promise.resolve(fetchResponse({
          likeCount: 0,
          dislikeCount: 0,
          repostCount: 0,
          likedByMe: false,
          dislikedByMe: false,
          repostedByMe: false,
        }))
      }

      return Promise.resolve(fetchResponse({}))
    })
  })

  it('removes an existing like with DELETE and updates the button state', async () => {
    const user = userEvent.setup()

    render(
      <PostCard
        post={{
          id: 'post-1',
          content: 'A post',
          createdAt: new Date(),
          author: { id: 'author-1', name: 'Author', image: null, profile: null },
          _count: { reactions: 0, comments: 1 },
          reactions: [],
        }}
        currentUserId="viewer-1"
        formatTimeAgo={() => 'now'}
      />,
    )

    await user.click(await screen.findByRole('button', { name: '1 comment' }))
    const likeButton = await screen.findByRole('button', { name: 'Like comment (1)' })
    await user.click(likeButton)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/feed/post-1/comments/comment-1/actions',
        expect.objectContaining({
          method: 'DELETE',
          body: JSON.stringify({ action: 'like' }),
        }),
      )
    })
    expect(await screen.findByRole('button', { name: 'Like comment (0)' })).toHaveAttribute('aria-pressed', 'false')
  })
})
