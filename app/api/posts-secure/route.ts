/**
 * Example Secure API Route
 * Demonstrates comprehensive security implementation
 */

import { NextRequest, NextResponse } from 'next/server'
import { withSecureRoute } from '@/lib/security-api-wrapper'
import { postSchema } from '@/lib/input-validation'
import { createAuditLog } from '@/lib/database-security'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import type { Prisma } from '@prisma/client'

/**
 * GET /api/posts-secure - List posts with security
 */
export const GET = withSecureRoute(
  async (req: NextRequest) => {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 100)
    const skip = parseInt(searchParams.get('skip') || '0')
    
    // Apply row-level security filter - simplified for type safety
    const where: Prisma.PostWhereInput = session?.user?.id
      ? {
          authorId: session.user.id
        }
      : {
          visibility: 'PUBLIC' as const
        }
    
    const posts = await prisma.post.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        _count: {
          select: {
            reactions: true,
            comments: true,
            shares: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip
    })
    
    const total = await prisma.post.count({ where })
    
    return NextResponse.json(
      {
        posts,
        pagination: {
          total,
          limit,
          skip,
          hasMore: skip + limit < total
        }
      },
      { status: 200 }
    )
  },
  {
    // Public endpoint but with rate limiting and security headers
    requireAuth: false,
    validateOrigin: true,
    methods: ['GET']
  }
)

/**
 * POST /api/posts-secure - Create post with full security
 */
export const POST = withSecureRoute(
  async (req: NextRequest) => {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    
    // Parse and validate input
    const body = await req.json()
    const validation = postSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: validation.error.issues
        },
        { status: 400 }
      )
    }
    
    const { content, visibility } = validation.data
    
    // Create post
    const post = await prisma.post.create({
      data: {
        content,
        visibility,
        authorId: session.user.id
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    })
    
    // Log creation
    await createAuditLog(
      session.user.id,
      'POST_CREATED',
      'post',
      post.id,
      { visibility },
      req.headers.get('x-forwarded-for') || undefined,
      req.headers.get('user-agent') || undefined
    )
    
    return NextResponse.json(
      { post },
      { status: 201 }
    )
  },
  {
    // Authenticated endpoint with full security
    requireAuth: true,
    validateOrigin: true,
    methods: ['POST']
  }
)

/**
 * DELETE /api/posts-secure/:id - Delete with ownership verification
 */
export const DELETE = withSecureRoute(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    
    const postId = id
    
    // Verify ownership
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true }
    })
    
    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      )
    }
    
    if (post.authorId !== session.user.id) {
      await createAuditLog(
        session.user.id,
        'UNAUTHORIZED_DELETE_ATTEMPT',
        'post',
        postId,
        {},
        req.headers.get('x-forwarded-for') || undefined
      )
      
      return NextResponse.json(
        { error: 'Forbidden - You do not own this post' },
        { status: 403 }
      )
    }
    
    // Delete the post
    await prisma.post.delete({
      where: { id: postId }
    })
    
    // Log deletion
    await createAuditLog(
      session.user.id,
      'POST_DELETED',
      'post',
      postId,
      {},
      req.headers.get('x-forwarded-for') || undefined,
      req.headers.get('user-agent') || undefined
    )
    
    return NextResponse.json(
      { message: 'Post deleted successfully' },
      { status: 200 }
    )
  },
  {
    requireAuth: true,
    requireResourceOwnership: {
      resourceIdParam: 'id',
      resourceType: 'post'
    },
    validateOrigin: true,
    methods: ['DELETE']
  }
)
