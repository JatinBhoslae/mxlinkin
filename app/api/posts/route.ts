import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { auth } from '@/lib/api-auth'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = parseInt(searchParams.get('skip') || '0')
    const userId = searchParams.get('userId')

    const where: Record<string, string> = {}
    
    if (userId) {
      where.userId = userId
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
        media: {
          select: {
            url: true,
            contentType: true,
            size: true
          }
        },
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      },

      orderBy: {
        createdAt: 'desc'
      },
      take: limit,
      skip
    });

    const total = await prisma.post.count({ where })

    return NextResponse.json(
      {
        posts,
        total,
        limit,
        skip
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Get posts error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}

// QA remediation (POST): post creation and collaborator consent.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'You must be logged in to create a post' },
        { status: 401 }
      )
    }

    const { content, image, visibility, media, collaboratorIds } = await req.json()

    if (!content || typeof content !== 'string' || !content.trim()) {
      return NextResponse.json(
        { error: 'Invalid content', message: 'Post content is required' },
        { status: 400 }
      )
    }

    // Get the user ID from the session email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, name:true, image:true }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found', message: 'User account not found' },
        { status: 404 }
      )
    }

    // QA: collaborators must be active accepted connections; only public personal posts are supported.
    const inviteIds: string[] = Array.isArray(collaboratorIds) ? [...new Set<string>(collaboratorIds)] : []
    if (inviteIds.length > 5 || inviteIds.some(id=>typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || id === user.id) || (inviteIds.length && (visibility || 'PUBLIC') !== 'PUBLIC')) return NextResponse.json({error:'Select up to five connected collaborators for a public post.'},{status:400})
    if (inviteIds.length) {
      const edges = await prisma.connection.findMany({where:{status:'ACCEPTED',OR:[{fromUserId:user.id,toUserId:{in:inviteIds}},{toUserId:user.id,fromUserId:{in:inviteIds}}]},select:{fromUserId:true,toUserId:true}})
      const allowed = new Set(edges.map(e=>e.fromUserId===user.id?e.toUserId:e.fromUserId))
      const active = await prisma.user.count({where:{id:{in:inviteIds},status:'ACTIVE'}})
      if (active!==inviteIds.length || inviteIds.some(id=>!allowed.has(id))) return NextResponse.json({error:'One or more collaborators are no longer available.'},{status:400})
    }
    const mediaFromPayload = Array.isArray(media)
      ? media
          .filter((item) => item && typeof item === 'object' && typeof item.url === 'string' && item.url.length > 0)
          .map((item) => ({
            url: item.url as string,
            contentType: typeof item.contentType === 'string' ? item.contentType : null,
            size: typeof item.size === 'number' ? item.size : null,
            s3Key: typeof item.s3Key === 'string' ? item.s3Key : null,
          }))
      : []

    if (typeof image === 'string' && image.length > 0) {
      mediaFromPayload.unshift({
        url: image,
        contentType: 'image/*',
        size: null,
        s3Key: null,
      })
    }

    // QA: commit post, invitations and recipient notifications together.
    const post = await prisma.$transaction(async tx => {
    const created = await tx.post.create({
      data: {
        authorId: user.id,
        content: content.trim(),
        collaborations: inviteIds.length ? { create: inviteIds.map(userId=>({userId})) } : undefined,
        visibility: (typeof visibility === 'string' ? visibility.toUpperCase() : 'PUBLIC') as 'PUBLIC' | 'CONNECTIONS' | 'PRIVATE',
        media: mediaFromPayload.length > 0
          ? {
              create: mediaFromPayload
            }
          : undefined
      },
      include: {
        author: {
          select: { id:true,name:true,image:true,
            profile: {
              include: {
                experiences: {
                  where: { isCurrent: true },
                  take: 1
                }
              }
            }
          }
        },
        media: {
          select: {
            url: true,
            contentType: true,
            size: true
          }
        },
        reactions: true,
        comments: true,
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      }
    });

    if(inviteIds.length) await tx.notification.createMany({data:inviteIds.map(userId=>({userId,type:'ADMIN_MESSAGE' as const,data:{type:'post_collaboration_invite',actorId:user.id,actorName:user.name||'Member',actorImage:user.image,postId:created.id,message:'invited you to collaborate on a post.',link:'/feed/collaborations'}}))});
    return created;
    });
    return NextResponse.json(post, { status: 201 })
  } catch (error) {
    console.error('Create post error:', error)
    return NextResponse.json(
        { error: 'Internal server error', message: 'Failed to create post' },
        { status: 500 }
      )
  }
}
