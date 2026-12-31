import { auth } from '@/lib/api-auth';
import { getCollection, updateCollection, deleteCollection } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

function isMobileCompat(req: NextRequest) {
  const userAgent = req.headers.get('user-agent') || '';
  return /dart|flutter/i.test(userAgent);
}

function mapCollectionDetail(collection: any) {
  return {
    id: collection.id,
    name: collection.name,
    description: collection.description,
    items: (collection.savedPosts || []).map((savedPost: any) => ({
      id: savedPost.id,
      itemType: 'post',
      itemId: savedPost.postId,
      title: savedPost.post?.content?.slice(0, 120) || 'Saved post',
      subtitle: savedPost.post?.author?.name || null,
      previewImage: null,
      metadata: null,
      sourceUrl: null,
      collectionId: collection.id,
      tags: [],
      savedAt: savedPost.savedAt,
      expiresAt: null,
    })),
    itemCount: collection.total ?? collection._count?.savedPosts ?? 0,
    coverImageUrl: null,
    isDefault: false,
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt,
  };
}

// GET /api/saved-items/collections/[collectionId] - Get collection details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const { collectionId } = await params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    const collection = await getCollection(collectionId, limit, offset);

    if (!collection) {
      return NextResponse.json(
        { error: 'Collection not found' },
        { status: 404 }
      );
    }

    if (isMobileCompat(req)) {
      return NextResponse.json(mapCollectionDetail(collection));
    }

    return NextResponse.json({
      success: true,
      data: collection,
      pagination: {
        page,
        limit,
        total: collection.total
      }
    });
  } catch (error) {
    console.error('Error fetching collection:', error);
    return NextResponse.json(
      { error: 'Failed to fetch collection' },
      { status: 500 }
    );
  }
}

// PATCH /api/saved-items/collections/[collectionId] - Update collection
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const { collectionId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { name, description, isPrivate } = body;

    const collection = await updateCollection(collectionId, session.user.id, {
      name,
      description,
      isPrivate
    });

    if (isMobileCompat(req)) {
      return NextResponse.json(mapCollectionDetail({ ...collection, savedPosts: [], total: 0 }));
    }

    return NextResponse.json({
      success: true,
      data: collection
    });
  } catch (error: any) {
    console.error('Error updating collection:', error);
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Failed to update collection' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ collectionId: string }> }
) {
  return PATCH(req, context);
}

// DELETE /api/saved-items/collections/[collectionId] - Delete collection
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const { collectionId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const success = await deleteCollection(collectionId, session.user.id);

    return NextResponse.json({
      success: true,
      message: 'Collection deleted successfully'
    });
  } catch (error: any) {
    console.error('Error deleting collection:', error);
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Failed to delete collection' },
      { status: 500 }
    );
  }
}
