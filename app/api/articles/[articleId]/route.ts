// Article Details, Update, Delete
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import {
  buildArticleTags,
  normalizeWorkflowState,
  parseCollaborationMetadata
} from '@/lib/article-collaboration';

// QA remediation (GET): article submission, suggestions and access to drafts.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  const article = await prisma.article.findUnique({
    where: { id: articleId },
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
      reactions: true,
      comments: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        }
      }
    }
  });

  if (!article) {
    return NextResponse.json(
        { error: 'Article not found' },
        { status: 404 });
  }

  // QA: unpublished articles are visible only to the author or listed collaborators.
  const metadata = parseCollaborationMetadata(article.tags)
  if (article.isDraft) { const session = await auth(); const id = session?.user?.id; if (!id || (id !== article.authorId && !metadata.collaboratorIds.includes(id))) return NextResponse.json({ error: "Article not found" }, {status:404}) }
  const collaborators = metadata.collaboratorIds.length
    ? await prisma.user.findMany({
        where: { id: { in: metadata.collaboratorIds } },
        select: { id: true, name: true, image: true }
      })
    : []

  // Increment view count
  await prisma.article.update({
    where: { id: articleId },

    data: { viewCount: { increment: 1 } }
  });

  return NextResponse.json({
    ...article,
    tags: metadata.plainTags,
    collaboration: {
      workflowState: metadata.workflowState,
      collaboratorIds: metadata.collaboratorIds,
      contributors: collaborators
    },
    likes: article.reactions.length,
    comments: article.comments.length
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { articleId } = await params;
  const updates = await req.json();

  const article = await prisma.article.findUnique({
    where: { id: articleId }
  });

  if (!article) {
    return NextResponse.json(
        { error: 'Article not found' },
        { status: 404 });
  }

  if (article.authorId !== session.user.id) {
    return NextResponse.json(
        { error: 'Only author can update' },
        { status: 403 });
  }

  const currentMetadata = parseCollaborationMetadata(article.tags)

  const nextPlainTags = Array.isArray(updates.tags)
    ? updates.tags.filter((tag: unknown): tag is string => typeof tag === 'string')
    : currentMetadata.plainTags

  const nextCollaborators = Array.isArray(updates.collaboratorIds)
    ? updates.collaboratorIds.filter((id: unknown): id is string => typeof id === 'string')
    : currentMetadata.collaboratorIds

  const nextWorkflow = normalizeWorkflowState(updates.workflowState, currentMetadata.workflowState)

  const builtTags = buildArticleTags(nextPlainTags, nextCollaborators, nextWorkflow)

  const updated = await prisma.article.update({
    where: { id: articleId },
    data: {
      title: updates.title || article.title,
      content: updates.content !== undefined ? updates.content : article.content,
      coverImage: updates.coverImage !== undefined ? updates.coverImage : article.coverImage,
      tags: builtTags,
      isDraft: updates.isDraft !== undefined ? updates.isDraft : article.isDraft,
      publishedAt: updates.isDraft === false && !article.publishedAt ? new Date() : article.publishedAt
    }
  });

  const collaboratorUsers = nextCollaborators.length
    ? await prisma.user.findMany({
        where: { id: { in: nextCollaborators } },
        select: { id: true, name: true, image: true, email: true }
      })
    : []

  return NextResponse.json({
    ...updated,
    tags: nextPlainTags,
    collaboration: {
      workflowState: nextWorkflow,
      collaboratorIds: nextCollaborators,
      contributors: collaboratorUsers
    }
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { articleId } = await params;

  const article = await prisma.article.findUnique({
    where: { id: articleId }
  });

  if (!article) {
    return NextResponse.json(
        { error: 'Article not found' },
        { status: 404 });
  }

  if (article.authorId !== session.user.id) {
    return NextResponse.json(
        { error: 'Only author can delete' },
        { status: 403 });
  }

  await prisma.article.delete({
    where: { id: articleId }
  });

  return NextResponse.json({ success: true });
}
