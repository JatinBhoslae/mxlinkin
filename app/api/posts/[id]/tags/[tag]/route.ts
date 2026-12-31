import { auth } from '@/lib/api-auth';
import { removeTagFromPost } from '@/lib/mention-service';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

// DELETE /api/posts/[id]/tags/[tag] - Remove a tag from a post
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; tag: string }> }
) {
  try {
    const { id, tag } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify post owner
    const post = await prisma.post.findUnique({
      where: { id },
      select: { authorId: true }
    });

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const success = await removeTagFromPost(id, tag);

    if (!success) {
      return NextResponse.json({ error: 'Tag not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Tag removed successfully'
    });
  } catch (error) {
    console.error('Error removing tag from post:', error);
    return NextResponse.json(
      { error: 'Failed to remove tag' },
      { status: 500 }
    );
  }
}
