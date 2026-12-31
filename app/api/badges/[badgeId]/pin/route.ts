import { auth } from '@/lib/api-auth';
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

async function writePins(pins: BadgePins) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(BADGE_PINS_FILE, JSON.stringify(pins, null, 2), 'utf-8');
}

export async function POST(
  _: Request,
  { params }: { params: Promise<{ badgeId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { badgeId } = await params;
  const pins = readPins();
  const userPins = new Set(pins[session.user.id] ?? []);
  userPins.add(badgeId);
  pins[session.user.id] = Array.from(userPins);
  await writePins(pins);

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ badgeId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { badgeId } = await params;
  const pins = readPins();
  const userPins = new Set(pins[session.user.id] ?? []);
  userPins.delete(badgeId);
  pins[session.user.id] = Array.from(userPins);
  await writePins(pins);

  return NextResponse.json({ success: true });
}
