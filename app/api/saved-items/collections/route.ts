import { auth } from '@/lib/api-auth';
import { createCollection, getUserCollections } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

function isMobileCompat(req: NextRequest) {
  const userAgent = req.headers.get('user-agent') || '';
  return /dart|flutter/i.test(userAgent);
}

function mapCollection(collection: any) {
  return {
    id: collection.id,
    name: collection.name,
    description: collection.description,
    items: [],
    itemCount: collection._count?.savedPosts ?? 0,
    coverImageUrl: null,
    isDefault: false,
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt,
  };
}

// GET /api/saved-items/collections - Get user's collections
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const collections = await getUserCollections(session.user.id);

    if (isMobileCompat(req)) {
      return NextResponse.json(collections.map(mapCollection));
    }

    return NextResponse.json({
      success: true,
      data: collections
    });
  } catch (error) {
    console.error('Error fetching collections:', error);
    return NextResponse.json(
      { error: 'Failed to fetch collections' },
      { status: 500 }
    );
  }
}

// POST /api/saved-items/collections - Create a collection
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { name, description, isPrivate } = body;

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Collection name is required' },
        { status: 400 }
      );
    }

    const collection = await createCollection(
      session.user.id,
      name,
      description,
      isPrivate ?? true
    );

    if (isMobileCompat(req)) {
      return NextResponse.json(mapCollection({ ...collection, _count: { savedPosts: 0 } }), { status: 201 });
    }

    return NextResponse.json({
      success: true,
      data: collection
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating collection:', error);
    if (error.message === 'Collection with this name already exists') {
      return NextResponse.json(
        { error: error.message },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create collection' },
      { status: 500 }
    );
  }
}
