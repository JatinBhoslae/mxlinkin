import { auth } from '@/lib/api-auth';
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const NEWSLETTER_FILE = path.join(RUNTIME_DIR, 'newsletter-store.json');

type RuntimeNewsletterArticle = {
  id: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  publishedAt: string;
};

type RuntimeNewsletter = {
  id: string;
  ownerId: string;
  subscribersCount: number;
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

function makeGrowthData(subscribers: number) {
  const now = new Date();
  const points = [] as Array<{ date: string; subscribers: number }>;
  for (let index = 4; index >= 0; index -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - index * 7);
    points.push({
      date: day.toISOString().split('T')[0],
      subscribers: Math.max(0, subscribers - index),
    });
  }
  return points;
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
    return NextResponse.json({
      totalSubscribers: 0,
      newSubscribersThisMonth: 0,
      totalViews: 0,
      totalLikes: 0,
      totalComments: 0,
      avgOpenRate: 0,
      growthData: makeGrowthData(0),
    });
  }

  const totalViews = newsletter.articles.reduce((sum, item) => sum + item.viewsCount, 0);
  const totalLikes = newsletter.articles.reduce((sum, item) => sum + item.likesCount, 0);
  const totalComments = newsletter.articles.reduce((sum, item) => sum + item.commentsCount, 0);

  const avgOpenRate = newsletter.articles.length
    ? Number(((totalViews / Math.max(newsletter.subscribersCount * newsletter.articles.length, 1)) * 100).toFixed(2))
    : 0;

  return NextResponse.json({
    totalSubscribers: newsletter.subscribersCount,
    newSubscribersThisMonth: Math.min(newsletter.subscribersCount, 3),
    totalViews,
    totalLikes,
    totalComments,
    avgOpenRate,
    growthData: makeGrowthData(newsletter.subscribersCount),
  });
}
