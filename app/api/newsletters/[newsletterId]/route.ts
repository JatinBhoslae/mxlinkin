import { auth } from '@/lib/api-auth';
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const NEWSLETTER_FILE = path.join(RUNTIME_DIR, 'newsletter-store.json');

type RuntimeNewsletterArticle = {
  id: string;
  title: string;
  subtitle?: string;
  coverImage?: string;
  content?: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  publishedAt: string;
};

type RuntimeNewsletter = {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  coverImage?: string;
  frequency?: string;
  subscribersCount: number;
  createdAt: string;
  articles: RuntimeNewsletterArticle[];
};

type RuntimeNewsletterStore = Record<string, RuntimeNewsletter>;

function readStore(): RuntimeNewsletterStore {
  try {
    if (!fs.existsSync(NEWSLETTER_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(NEWSLETTER_FILE, 'utf-8')) as RuntimeNewsletterStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStore(store: RuntimeNewsletterStore) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(NEWSLETTER_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { newsletterId } = await params;
  const store = readStore();
  const newsletter = store[newsletterId];

  if (!newsletter) {
    return NextResponse.json(
      {
        id: newsletterId,
        title: `Newsletter ${newsletterId}`,
        description: 'Newsletter details',
        authorId: userId,
        authorName: session.user?.name ?? 'You',
        authorImage: session.user?.image ?? null,
        subscribersCount: 0,
        articlesCount: 0,
        frequency: 'weekly',
        isSubscribed: false,
        isOwner: true,
        createdAt: new Date().toISOString(),
        recentArticles: [],
      },
      { status: 200 }
    );
  }

  return NextResponse.json({
    id: newsletter.id,
    title: newsletter.title,
    description: newsletter.description,
    coverImage: newsletter.coverImage,
    authorId: newsletter.ownerId,
    authorName: session.user?.name ?? 'You',
    authorImage: session.user?.image ?? null,
    subscribersCount: newsletter.subscribersCount,
    articlesCount: newsletter.articles.length,
    frequency: newsletter.frequency,
    isSubscribed: newsletter.ownerId !== userId,
    isOwner: newsletter.ownerId === userId,
    createdAt: newsletter.createdAt,
    recentArticles: newsletter.articles.slice(0, 3),
  });
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { newsletterId } = await params;
  const store = readStore();
  const newsletter = store[newsletterId];

  if (!newsletter) {
    return NextResponse.json({ success: true });
  }

  if (newsletter.ownerId !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  delete store[newsletterId];
  await writeStore(store);

  return NextResponse.json({ success: true });
}
