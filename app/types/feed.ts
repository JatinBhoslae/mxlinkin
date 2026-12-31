// Feed-related types

export interface Author {
  id: string
  name: string | null
  image?: string | null
  email?: string | null
}

export interface Hashtag {
  name: string
  id?: string
  usageCount?: number
}

export interface MediaItem {
  url: string
  contentType: string
  s3Key?: string
  size?: number
}

export interface Reaction {
  type: 'LIKE' | 'CELEBRATE' | 'SUPPORT' | 'INSIGHTFUL' | 'CURIOUS'
  userId: string
}

export interface Comment {
  id: string
  content: string
  createdAt: string
  author: Author
  likeCount?: number
  dislikeCount?: number
  repostCount?: number
  likedByMe?: boolean
  dislikedByMe?: boolean
  repostedByMe?: boolean
  replies?: Comment[]
  parentId?: string | null
}

export interface Post {
  id: string
  content: string
  createdAt: string
  updatedAt: string
  author: Author
  visibility?: string
  comments?: Comment[]
  hashtags: Hashtag[]
  media: MediaItem[]
  reactions: Reaction[]
  userReaction: string | null
  _count: {
    comments: number
    reactions: number
    shares: number
  }
  viewCount?: number
}

export interface PostCardProps {
  post: Post
  onDelete?: (postId: string) => void
}
