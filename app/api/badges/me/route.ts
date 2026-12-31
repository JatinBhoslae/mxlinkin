import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const BADGE_PINS_FILE = path.join(RUNTIME_DIR, 'badge-pins.json');

type BadgePins = Record<string, string[]>;

function readPins(): BadgePins {
  try {
    if (!fs.existsSync(BADGE_PINS_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(BADGE_PINS_FILE, 'utf-8')) as BadgePins;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const pins = new Set(readPins()[userId] ?? []);

    const userBadges = await prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { awardedAt: 'desc' },
    });

    const payload = userBadges.map((entry) => ({
      id: entry.id,
      badgeId: entry.badgeId,
      badgeName: entry.badge.name,
      description: entry.badge.description,
      iconUrl: entry.badge.iconUrl,
      isPinned: pins.has(entry.badgeId),
      earnedAt: entry.awardedAt,
      source: entry.reason ?? 'achievement',
      shareUrl: `/badges/${entry.badgeId}?user=${userId}`,
    }));

    return NextResponse.json(payload);
  } catch (error) {
    console.error('Error fetching my badges:', error);
    return NextResponse.json({ error: 'Failed to fetch badges' }, { status: 500 });
  }
}
