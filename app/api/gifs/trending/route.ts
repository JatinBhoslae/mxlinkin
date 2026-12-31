// Trending GIFs
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '25'), 50);

  const GIPHY_API_KEY = process.env.GIPHY_API_KEY || 'demo';

  try {
    const response = await fetch(
      `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=${limit}&rating=g`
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

    return NextResponse.json({ gifs });
  } catch (error: any) {
    console.error('Trending GIFs error:', error);
    return NextResponse.json(
        { error: error.message  },
        { status: 500 });
  }
}
