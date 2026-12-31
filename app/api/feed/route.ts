import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { getFeedRecommendations } from '@/lib/recommendations-engine'
import { NextRequest, NextResponse } from 'next/server'

interface WhereInput {
  authorId?: {
    in: string[]
  } | string
  hashtags?: {
    some: {
      name: string
    }
  }
}

interface MediaInput {
  url: string
  contentType: string
  s3Key?: string
  size?: number
}

// GET /api/feed - Get paginated posts (all or my network)
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const tab = searchParams.get('tab') || 'all' // 'all' or 'network'
    const sort = searchParams.get('sort') || 'recent' // 'recent' or 'top'
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = 20
    const skip = (page - 1) * limit
    const hashtag = searchParams.get('hashtag')?.toLowerCase()
    const authorId = searchParams.get('authorId')

    if (tab === 'for-you') {
      const recommendedPosts = await getFeedRecommendations(session.user.id, 100)

      recommendedPosts.sort((a, b) => {
        if (sort === 'top') {
          return (
            b._count.reactions - a._count.reactions ||
            b._count.comments - a._count.comments ||
            b._count.shares - a._count.shares ||
            b.createdAt.getTime() - a.createdAt.getTime()
          )
        }

        return b.createdAt.getTime() - a.createdAt.getTime()
      })

      const posts = recommendedPosts.slice(skip, skip + limit)

      return NextResponse.json({
        posts: posts.map((post) => ({
          ...post,
          userReaction: post.reactions.find(
            (reaction: { userId: string; type: string }) => reaction.userId === session.user!.id
          )?.type || null,
          poll: post.poll
            ? {
                ...post.poll,
                userVoteOptionId: post.poll.options.find((option: {
                  id: string
                  votes: Array<{ userId: string }>
                }) =>
                  option.votes.some((vote) => vote.userId === session.user!.id),
                )?.id ?? null,
              }
            : null,
        })),
        pagination: {
          page,
          limit,
          total: recommendedPosts.length,
          pages: Math.ceil(recommendedPosts.length / limit)
        }
      })
    }

    let where: WhereInput = {}

    if (authorId) {
      where.authorId = authorId
    } else if (tab === 'network') {
      // Get posts from connected users
      const connections = await prisma.connection.findMany({
        where: {
          OR: [
            { fromUserId: session.user.id, status: 'ACCEPTED' },
            { toUserId: session.user.id, status: 'ACCEPTED' }
          ]
        },

        select: {
          fromUserId: true,
          toUserId: true
        }
      })

      const connectedUserIds = new Set<string>()
      connections.forEach((conn) => {
        if (conn.fromUserId === session.user!.id) connectedUserIds.add(conn.toUserId)
        else connectedUserIds.add(conn.fromUserId)
      })

      where = {
        authorId: {
          in: Array.from(connectedUserIds)
        }
      }
    }

    // Filter by hashtag if provided
    if (hashtag) {
      where = {
        ...where,
        hashtags: {
          some: {
            name: hashtag
          }
        }
      }
    }

    const orderBy =
      sort === 'top'
        ? [
            { reactions: { _count: 'desc' as const } },
            { comments: { _count: 'desc' as const } },
            { shares: { _count: 'desc' as const } },
            { createdAt: 'desc' as const },
          ]
        : [{ createdAt: 'desc' as const }]

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
              profile: {
                select: {
                  experiences: {
                    where: { isCurrent: true },
                    select: {
                      title: true,
                      company: true,
                      isCurrent: true
                    },
                    take: 1
                  }
                }
              }
            }
          },
          reactions: {
            select: {
              id: true,
              type: true,
              userId: true
            }
          },
          _count: {
            select: {
              comments: true,
              reactions: true,
              shares: true
            }
          },
          hashtags: {
            select: {
              name: true
            }
          },
          media: {
            select: {
              url: true,
              contentType: true
            }
          },
          poll: {
            include: {
              options: {
                include: {
                  votes: {
                    select: {
                      userId: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy,
        take: limit,
        skip
      }),
      prisma.post.count({ where }),
    ])

    return NextResponse.json({
      posts: posts.map((post) => ({
        ...post,
        userReaction: post.reactions.find((r) => r.userId === session.user!.id)?.type || null,
        poll: post.poll
          ? {
              ...post.poll,
              userVoteOptionId:
                post.poll.options.find((opt) =>
                  (opt as { votes?: Array<{ userId: string }> }).votes?.some(
                    (vote: { userId: string }) => vote.userId === session.user!.id,
                  ),
                )?.id ?? null,
            }
          : null,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Feed GET error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch feed' },
        { status: 500 })
  }
}

// POST /api/feed - Create new post
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { content, visibility, media, hashtags } = body

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Post content is required' },
        { status: 400 })
    }

    if (content.length > 5000) {
      return NextResponse.json(
        { error: 'Post content exceeds 5000 characters' },
        { status: 400 })
    }

    // Extract hashtags from content
    const hashtagRegex = /#[\w]+/g
    const extractedHashtags = content.match(hashtagRegex) || []
    const uniqueHashtags = [...new Set([...extractedHashtags, ...(hashtags || [])])]
      .slice(0, 10)
      .map((tag) => tag.toLowerCase().replace('#', ''))

    // Create post with hashtags
    const post = await prisma.post.create({
      data: {
        authorId: session.user.id,
        content,
        visibility: visibility || 'PUBLIC',
        hashtags: {
          connectOrCreate: uniqueHashtags.map((tag) => ({
            where: { name: tag },
            create: { name: tag }
          }))
        },
        media: media
          ? {
              create: media.map((m: MediaInput) => ({
                url: m.url,
                contentType: m.contentType,
                s3Key: m.s3Key,
                size: m.size
              }))
            }
          : undefined
      },

      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true,
            profile: {
              select: {
                experiences: {
                  where: { isCurrent: true },
                  select: {
                    title: true,
                    company: true,
                    isCurrent: true
                  },
                  take: 1
                }
              }
            }
          }
        },
        hashtags: {
          select: {
            name: true
          }
        },
        media: {
          select: {
            url: true,
            contentType: true
          }
        },
        _count: {
          select: {
            comments: true,
            reactions: true,
            shares: true
          }
        }
      }
    })

    return NextResponse.json(post, { status: 201 })
  } catch (error) {
    console.error('Post creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create post' },
        { status: 500 })
  }
}
