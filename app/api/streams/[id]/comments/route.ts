import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const STREAM_COMMENTS_FILE = path.join(RUNTIME_DIR, 'stream-comments.json');

type RuntimeStreamComment = {
  id: string;
  streamId: string;
  userId: string;
  userName: string;
  content: string;
  likes: number;
  replies: number;
  timestamp: string;
};

type StreamCommentStore = Record<string, RuntimeStreamComment[]>;

function readStore(): StreamCommentStore {
  try {
    if (!fs.existsSync(STREAM_COMMENTS_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(STREAM_COMMENTS_FILE, 'utf-8')) as StreamCommentStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStore(store: StreamCommentStore) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(STREAM_COMMENTS_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const search = req.nextUrl.searchParams;
  const page = Math.max(1, Number(search.get('page') ?? '1'));
  const pageSize = Math.min(50, Math.max(1, Number(search.get('pageSize') ?? '20')));

  const store = readStore();
  const comments = store[id] ?? [];
  const start = (page - 1) * pageSize;
  const paged = comments.slice(start, start + pageSize);

  return NextResponse.json({
    comments: paged,
    total: comments.length,
    page,
    pageSize,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const content = typeof body?.content === 'string' ? body.content.trim() : '';
  if (!content) {
    return NextResponse.json({ error: 'content is required' }, { status: 400 });
  }

  const { id } = await params;
  const store = readStore();
  const item: RuntimeStreamComment = {
    id: crypto.randomUUID(),
    streamId: id,
    userId: session.user.id,
    userName: session.user.name ?? 'Anonymous',
    content,
    likes: 0,
    replies: 0,
    timestamp: new Date().toISOString(),
  };

  const current = store[id] ?? [];
  store[id] = [item, ...current];
  await writeStore(store);

  return NextResponse.json(item, { status: 201 });
}
