import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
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

function ensureNewsletter(store: RuntimeNewsletterStore, newsletterId: string, userId: string) {
  if (store[newsletterId]) return store[newsletterId];

  const created: RuntimeNewsletter = {
    id: newsletterId,
    ownerId: userId,
    title: `Newsletter ${newsletterId}`,
    description: 'Newsletter details',
    subscribersCount: 0,
    createdAt: new Date().toISOString(),
    frequency: 'weekly',
    articles: [],
  };

  store[newsletterId] = created;
  return created;
}

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { newsletterId } = await params;
  const store = readStore();
  const newsletter = ensureNewsletter(store, newsletterId, userId);

  return NextResponse.json(newsletter.articles);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 });
  }

  const { newsletterId } = await params;
  const store = readStore();
  const newsletter = ensureNewsletter(store, newsletterId, userId);

  if (newsletter.ownerId !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const article: RuntimeNewsletterArticle = {
    id: crypto.randomUUID(),
    title,
    subtitle: typeof body?.subtitle === 'string' ? body.subtitle : undefined,
    coverImage: typeof body?.coverImage === 'string' ? body.coverImage : undefined,
    content: typeof body?.content === 'string' ? body.content : undefined,
    likesCount: 0,
    commentsCount: 0,
    viewsCount: 0,
    publishedAt: new Date().toISOString(),
  };

  newsletter.articles.unshift(article);
  await writeStore(store);

  return NextResponse.json(article, { status: 201 });
}
