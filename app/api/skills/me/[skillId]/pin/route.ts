import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const SKILL_META_FILE = path.join(RUNTIME_DIR, 'user-skill-meta.json');

type SkillMeta = {
  level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  isPinned?: boolean;
  addedAt?: string;
};

type UserSkillMetaStore = Record<string, Record<string, SkillMeta>>;

function readStore(): UserSkillMetaStore {
  try {
    if (!fs.existsSync(SKILL_META_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(SKILL_META_FILE, 'utf-8')) as UserSkillMetaStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStore(store: UserSkillMetaStore) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(SKILL_META_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

async function assertOwnedSkill(skillId: string, userId: string) {
  const skill = await prisma.skill.findUnique({
    where: { id: skillId },
    include: {
      profile: {
        select: {
          userId: true,
        },
      },
    },
  });
  return !!skill && skill.profile.userId === userId;
}

export async function POST(
  _: Request,
  { params }: { params: Promise<{ skillId: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { skillId } = await params;
  const owned = await assertOwnedSkill(skillId, userId);
  if (!owned) {
    return NextResponse.json({ error: 'Skill not found' }, { status: 404 });
  }

  const store = readStore();
  store[userId] ??= {};
  store[userId][skillId] = {
    ...(store[userId][skillId] ?? {}),
    isPinned: true,
  };
  await writeStore(store);

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ skillId: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { skillId } = await params;
  const owned = await assertOwnedSkill(skillId, userId);
  if (!owned) {
    return NextResponse.json({ error: 'Skill not found' }, { status: 404 });
  }

  const store = readStore();
  store[userId] ??= {};
  store[userId][skillId] = {
    ...(store[userId][skillId] ?? {}),
    isPinned: false,
  };
  await writeStore(store);

  return NextResponse.json({ success: true });
}
