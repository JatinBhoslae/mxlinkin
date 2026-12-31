import { getHashtagDetails, getHashtagPosts, getSuggestedHashtags } from '@/lib/hashtag-service';
import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/hashtags/[name] - Get hashtag details and suggested related hashtags
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    const { searchParams } = new URL(req.url);
    const include = searchParams.get('include'); // 'posts', 'suggestions', 'both'

    const hashtag = await getHashtagDetails(name);

    if (!hashtag) {
      return NextResponse.json(
        { error: 'Hashtag not found' },
        { status: 404 }
      );
    }

    const response: any = {
      success: true,
      data: hashtag
    };

    // Include posts if requested
    if (include === 'posts' || include === 'both') {
      const session = await auth();
      const posts = await getHashtagPosts(
        name,
        10,
        0,
        session?.user?.id
      );
      response.posts = posts;
    }

    // Include suggested hashtags if requested
    if (include === 'suggestions' || include === 'both') {
      const suggestions = await getSuggestedHashtags(name, 10);
      response.suggestions = suggestions;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching hashtag details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch hashtag details' },
      { status: 500 }
    );
  }
}
