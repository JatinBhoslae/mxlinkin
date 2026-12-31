import { auth } from '@/lib/api-auth';
import { getSavedJobs, getSavedPosts, saveJob, savePost } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

function mapSavedPostItem(item: any) {
  return {
    id: item.id,
    itemType: 'post',
    itemId: item.postId,
    title: item.post?.content?.slice(0, 120) || 'Saved post',
    subtitle: item.post?.author?.name || null,
    previewImage: null,
    metadata: null,
    sourceUrl: null,
    collectionId: item.collectionId,
    tags: [],
    savedAt: item.savedAt,
    expiresAt: null,
  };
}

function mapSavedJobItem(item: any) {
  return {
    id: item.id,
    itemType: 'job',
    itemId: item.jobId,
    title: item.job?.title || 'Saved job',
    subtitle: item.job?.company || null,
    previewImage: null,
    metadata: item.job?.location || null,
    sourceUrl: null,
    collectionId: null,
    tags: [],
    savedAt: item.savedAt,
    expiresAt: null,
  };
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = (searchParams.get('type') || '').toLowerCase();

  if (type === 'post') {
    const savedPosts = await getSavedPosts(session.user.id, 100, 0);
    return NextResponse.json(savedPosts.posts.map(mapSavedPostItem));
  }

  if (type === 'job') {
    const savedJobs = await getSavedJobs(session.user.id, 100, 0);
    return NextResponse.json(savedJobs.jobs.map(mapSavedJobItem));
  }

  const [savedPosts, savedJobs] = await Promise.all([
    getSavedPosts(session.user.id, 100, 0),
    getSavedJobs(session.user.id, 100, 0),
  ]);

  return NextResponse.json([
    ...savedPosts.posts.map(mapSavedPostItem),
    ...savedJobs.jobs.map(mapSavedJobItem),
  ]);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const itemType = String(body?.itemType || '').toLowerCase();
  const itemId = body?.itemId;

  if (!itemType || !itemId) {
    return NextResponse.json({ error: 'itemType and itemId are required' }, { status: 400 });
  }

  if (itemType === 'post') {
    const saved = await savePost(session.user.id, itemId, body?.collectionId);
    return NextResponse.json({ success: true, data: saved });
  }

  if (itemType === 'job') {
    const saved = await saveJob(session.user.id, itemId);
    return NextResponse.json({ success: true, data: saved });
  }

  return NextResponse.json({ success: true, data: { itemType, itemId } });
}
