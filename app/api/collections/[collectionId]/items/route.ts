import { auth } from '@/lib/api-auth';
import { addPostToCollection, getCollection } from '@/lib/collection-service';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  const session = await auth();
  const { collectionId } = await params;

  const { searchParams } = new URL(req.url);
  const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1);
  const pageSize = Math.min(Math.max(parseInt(searchParams.get('pageSize') || '10', 10), 1), 100);
  const offset = (page - 1) * pageSize;

  const result = await getCollection(collectionId, pageSize, offset, session?.user?.id);

  return NextResponse.json({
    items: result.posts.map((post: any) => ({
      id: post.id,
      collectionId,
      itemType: 'post',
      itemId: post.id,
      note: null,
      addedAt: post.createdAt,
      post,
      article: null,
    })),
    total: result.total,
    page,
    pageSize,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { collectionId } = await params;
  const body = await req.json().catch(() => ({}));

  if (body?.itemType !== 'post') {
    return NextResponse.json({ error: 'Only post items are supported' }, { status: 400 });
  }

  if (!body?.itemId || typeof body.itemId !== 'string') {
    return NextResponse.json({ error: 'itemId is required' }, { status: 400 });
  }

  const added = await addPostToCollection(collectionId, body.itemId, session.user.id);
  return NextResponse.json({
    id: added.id,
    collectionId,
    itemType: 'post',
    itemId: added.postId,
    note: body?.note || null,
    addedAt: added.addedAt,
  }, { status: 201 });
}
