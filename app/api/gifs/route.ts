// GIF Search and Attachment (using GIPHY API)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q');
  const limit = Math.min(parseInt(searchParams.get('limit') || '25'), 50);

  if (!query) {
    return NextResponse.json(
        { error: 'Search query required' },
        { status: 400 });
  }

  // TODO: Use actual GIPHY API key
  const GIPHY_API_KEY = process.env.GIPHY_API_KEY || 'demo';

  try {
    const response = await fetch(
      `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(query)}&limit=${limit}&rating=g`
    );

    if (!response.ok) {
      throw new Error('GIPHY API error');
    }

    const data = await response.json();

    const gifs = data.data.map((gif: any) => ({
      id: gif.id,
      title: gif.title,
      url: gif.images.fixed_height.url,
      previewUrl: gif.images.fixed_height_small.url,
      width: gif.images.fixed_height.width,
      height: gif.images.fixed_height.height
    }));

    return NextResponse.json({
      gifs,
      total: data.pagination.total_count
    });
  } catch (error: any) {
    console.error('GIF search error:', error);
    return NextResponse.json(
        { error: error.message  },
        { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { gifUrl, gifId, postId, messageId } = await req.json();

  if (!gifUrl) {
    return NextResponse.json(
        { error: 'GIF URL required' },
        { status: 400 });
  }

  // Store GIF attachment
  const gif = await prisma.gifAttachment.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      gifUrl,
      gifId,
      postId,
      messageId
    }
  });

  return NextResponse.json(gif);
}
