import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import { getNewsletterSubscriberCount } from '@/lib/newsletter-subs'
import {
  buildArticleTags,
  normalizeWorkflowState,
  parseCollaborationMetadata,
  type ArticleWorkflowState
} from '@/lib/article-collaboration'

// POST /api/articles - create article
// QA remediation (POST): article submission, suggestions and access to drafts.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const {
      title,
      content,
      coverImage,
      tags,
      isDraft,
      collaboratorIds,
      collaboratorEmails,
      workflowState
    } = await req.json()

    // QA: validate the real fields, not optional tags or client session state.
    if (typeof title !== "string" || !title.trim() || title.length > 200 || typeof content !== "string" || !content.trim()) {
      return NextResponse.json(
        { error: typeof title !== 'string' || !title.trim() ? 'Article title is required' : title.length > 200 ? 'Article title must be 200 characters or fewer' : 'Article content is required' },
        { status: 400 })
    }

    const normalizedTags = Array.isArray(tags)
      ? tags.filter((tag: unknown): tag is string => typeof tag === 'string')
      : []

    let normalizedCollaboratorIds = Array.isArray(collaboratorIds)
      ? collaboratorIds.filter((id: unknown): id is string => typeof id === 'string')
      : []

    const normalizedCollaboratorEmails = Array.isArray(collaboratorEmails)
      ? collaboratorEmails
          .filter((email: unknown): email is string => typeof email === 'string')
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean)
      : []

    if (normalizedCollaboratorEmails.length > 0) {
      const usersByEmail = await prisma.user.findMany({
        where: { email: { in: normalizedCollaboratorEmails } },
        select: { id: true }
      })
      const edges=await prisma.connection.findMany({where:{status:'ACCEPTED',OR:[{fromUserId:session.user.id},{toUserId:session.user.id}]},select:{fromUserId:true,toUserId:true}})
      const connectedIds=edges.map(e=>e.fromUserId===session.user.id?e.toUserId:e.fromUserId)
      const contacts=await prisma.profile.findMany({where:{userId:{in:connectedIds},contactEmail:{in:normalizedCollaboratorEmails,mode:'insensitive'}},select:{userId:true,user:{select:{privacySettings:{select:{profileVisibility:true,extraPreferences:true}}}}}})
      const matchingContacts=contacts.filter(row=>{const settings=row.user.privacySettings;const extra=(settings?.extraPreferences||{}) as Record<string,unknown>;return settings && ['public','connections'].includes(settings.profileVisibility) && ['public','connections'].includes(String(extra.emailVisibility))})
      normalizedCollaboratorIds = Array.from(
        new Set([...normalizedCollaboratorIds, ...usersByEmail.map((user) => user.id), ...matchingContacts.map(p=>p.userId)])
      )
    }

    const finalWorkflowState = normalizeWorkflowState(
      workflowState,
      isDraft === false ? 'PUBLISHED' : 'DRAFT'
    ) as ArticleWorkflowState

    const storedTags = buildArticleTags(
      normalizedTags,
      normalizedCollaboratorIds,
      finalWorkflowState
    )

    const article = await prisma.article.create({
      data: {
        authorId: session.user.id,
        title,
        content,
        coverImage: coverImage || null,
        tags: storedTags,
        isDraft: isDraft !== false, // default to draft
        publishedAt: isDraft === false ? new Date() : null
      }
    })

    return NextResponse.json(
      {
        ...article,
        tags: storedTags,
        collaboration: {
          workflowState: finalWorkflowState,
          collaboratorIds: normalizedCollaboratorIds
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create article error:', error)
    return NextResponse.json(
        { error: 'Failed to create article' },
        { status: 500 })
  }
}

// GET /api/articles - list published articles
export async function GET(req: NextRequest) {
  try {
    const limit = parseInt(req.nextUrl.searchParams.get('limit') || '20')
    const offset = parseInt(req.nextUrl.searchParams.get('offset') || '0')

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where: {
          isDraft: false,
          publishedAt: { not: null }
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: {
                  headline: true
                }
              }
            }
          },
          _count: { select: { comments: true, reactions: true } }
        },
        orderBy: { publishedAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.article.count({ 
        where: { 
          isDraft: false,
          publishedAt: { not: null }
        } 
      }),
    ])

    const collaboratorIdSet = new Set<string>()
    for (const article of articles) {
      const metadata = parseCollaborationMetadata(article.tags)
      for (const collaboratorId of metadata.collaboratorIds) {
        collaboratorIdSet.add(collaboratorId)
      }
    }

    const collaborators = collaboratorIdSet.size
      ? await prisma.user.findMany({
          where: { id: { in: Array.from(collaboratorIdSet) } },
          select: { id: true, name: true, image: true }
        })
      : []

    const collaboratorMap = new Map(collaborators.map((collaborator) => [collaborator.id, collaborator]))

    return NextResponse.json({
      articles: articles.map((a) => {
        const metadata = parseCollaborationMetadata(a.tags)
        return {
        id: a.id,
        authorId: a.authorId,
        author: {
          id: a.author.id,
          name: a.author.name,
          image: a.author.image,
          headline: a.author.profile?.headline || null
        },
        title: a.title,
        content: a.content,
        coverImage: a.coverImage,
        tags: metadata.plainTags,
        viewCount: a.viewCount,
        publishedAt: a.publishedAt,
        createdAt: a.createdAt,
        commentCount: a._count.comments,
        reactionCount: a._count.reactions,
        subscribers: getNewsletterSubscriberCount(a.id),
        subscriberCount: getNewsletterSubscriberCount(a.id),
        collaboration: {
          workflowState: metadata.workflowState,
          contributors: metadata.collaboratorIds
            .map((id) => collaboratorMap.get(id))
            .filter((user): user is { id: string; name: string | null; image: string | null } => Boolean(user))
        }
      }
      }),
      total,
      limit,
      offset
    });
  } catch (error) {
    console.error('Get articles error:', error);
    return NextResponse.json(
      { error: 'Failed to load articles' },
      { status: 500 }
    );
  }
}
