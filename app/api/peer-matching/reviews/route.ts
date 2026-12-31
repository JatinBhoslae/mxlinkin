import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const PEER_REVIEWS_FILE = path.join(RUNTIME_DIR, 'peer-reviews.json');

type RuntimePeerReview = {
  id: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  communication: number;
  collaboration: number;
  ownership: number;
  feedback?: string;
  createdAt: string;
};

function readRuntimeReviews(): RuntimePeerReview[] {
  try {
    if (!fs.existsSync(PEER_REVIEWS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(PEER_REVIEWS_FILE, 'utf-8')) as RuntimePeerReview[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeRuntimeReviews(items: RuntimePeerReview[]) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(PEER_REVIEWS_FILE, JSON.stringify(items, null, 2), 'utf-8');
}

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const runtime = readRuntimeReviews().filter((item) => item.revieweeId === userId);
  return NextResponse.json(runtime);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const revieweeId = typeof body?.revieweeId === 'string' ? body.revieweeId : '';
  if (!revieweeId) {
    return NextResponse.json({ error: 'revieweeId is required' }, { status: 400 });
  }

  const communication = Number(body?.communication ?? 0);
  const collaboration = Number(body?.collaboration ?? 0);
  const ownership = Number(body?.ownership ?? 0);

  const reviewer = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });

  const next: RuntimePeerReview = {
    id: crypto.randomUUID(),
    reviewerId: userId,
    reviewerName: reviewer?.name ?? 'Anonymous',
    revieweeId,
    communication,
    collaboration,
    ownership,
    feedback: typeof body?.feedback === 'string' ? body.feedback : undefined,
    createdAt: new Date().toISOString(),
  };

  const runtime = readRuntimeReviews();
  runtime.unshift(next);
  await writeRuntimeReviews(runtime);

  return NextResponse.json({ success: true }, { status: 201 });
}
