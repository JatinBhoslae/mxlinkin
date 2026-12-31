import { auth } from '@/lib/api-auth';
import { unsavePost } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// DELETE /api/saved-items/posts/[postId] - Unsave a post
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const { postId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await unsavePost(session.user.id, postId);

    return NextResponse.json({
      success: true,
      message: 'Post unsaved successfully'
    });
  } catch (error) {
    console.error('Error unsaving post:', error);
    return NextResponse.json(
      { error: 'Failed to unsave post' },
      { status: 500 }
    );
  }
}
