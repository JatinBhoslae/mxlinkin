// Publish scheduled post immediately
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { postId } = await params;

  const scheduledPost = await prisma.scheduledPost.findUnique({
    where: { id: postId }
  });

  if (!scheduledPost) {
    return NextResponse.json(
        { error: 'Scheduled post not found' },
        { status: 404 });
  }

  if (scheduledPost.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  if (scheduledPost.status === 'PUBLISHED') {
    return NextResponse.json(
        { error: 'Post already published' },
        { status: 400 });
  }

  // Persist hashtags and media stored with the scheduled post
  const scheduledHashtags = Array.isArray(scheduledPost.hashtags)
    ? (scheduledPost.hashtags as unknown[])
        .filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
        .slice(0, 10)
        .map((tag) => tag.toLowerCase().replace('#', ''))
    : []

  const scheduledMedia = Array.isArray(scheduledPost.media)
    ? (scheduledPost.media as unknown[])
        .filter((m): m is { url: string; contentType?: string; size?: number; s3Key?: string } =>
          typeof m === 'object' && m !== null && typeof (m as { url?: unknown }).url === 'string')
        .map((m) => ({
          url: m.url,
          contentType: typeof m.contentType === 'string' ? m.contentType : null,
          size: typeof m.size === 'number' ? m.size : null,
          s3Key: typeof m.s3Key === 'string' ? m.s3Key : null,
        }))
    : []

  // Create the actual post
  const post = await prisma.post.create({
    data: {
      id: crypto.randomUUID(),
      authorId: session.user.id,
      content: scheduledPost.content,
      visibility: scheduledPost.visibility,
      hashtags: scheduledHashtags.length
        ? {
            connectOrCreate: scheduledHashtags.map((tag) => ({
              where: { name: tag },
              create: { name: tag }
            }))
          }
        : undefined,
      media: scheduledMedia.length
        ? { create: scheduledMedia }
        : undefined
    }
  });

  // Update scheduled post status
  await prisma.scheduledPost.update({
    where: { id: postId },
    data: {
      status: 'PUBLISHED',
      publishedAt: new Date()
    }
  });

  return NextResponse.json({
    success: true,
    post
  });
}
