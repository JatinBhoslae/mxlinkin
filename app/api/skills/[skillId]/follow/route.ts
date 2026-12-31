import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const SKILL_FOLLOW_FILE = path.join(RUNTIME_DIR, 'skill-follows.json');

type SkillFollowRecord = {
  userId: string;
  skillId: string;
  createdAt: string;
};

function readFollows(): SkillFollowRecord[] {
  try {
    if (!fs.existsSync(SKILL_FOLLOW_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(SKILL_FOLLOW_FILE, 'utf-8')) as SkillFollowRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveFollows(items: SkillFollowRecord[]) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(SKILL_FOLLOW_FILE, JSON.stringify(items, null, 2), 'utf-8');
}

async function ensureSkillExists(skillId: string) {
  const skill = await prisma.skill.findUnique({ where: { id: skillId }, select: { id: true } });
  return !!skill;
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ skillId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const { skillId } = await params;
  const exists = await ensureSkillExists(skillId);
  if (!exists) {
    return NextResponse.json({ error: 'Skill not found' }, { status: 404 });
  }

  const follows = readFollows();
  const already = follows.some((item) => item.userId === userId && item.skillId === skillId);
  if (!already) {
    follows.push({ userId, skillId, createdAt: new Date().toISOString() });
    await saveFollows(follows);
  }

  return NextResponse.json({ success: true, isFollowing: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ skillId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const { skillId } = await params;
  const follows = readFollows();
  const next = follows.filter((item) => !(item.userId === userId && item.skillId === skillId));
  if (next.length !== follows.length) {
    await saveFollows(next);
  }

  return NextResponse.json({ success: true, isFollowing: false });
}
