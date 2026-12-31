import { auth } from '@/lib/api-auth';
import { requireAdmin } from '@/lib/admin-rbac';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const CONTROLS_FILE = path.join(RUNTIME_DIR, 'enterprise-controls.json');

type Controls = {
  require2fa: boolean;
  exportAuditLogs: boolean;
  restrictExternalInvites: boolean;
  pendingAccessRequests: number;
  policyViolations: number;
};

const defaultControls: Controls = {
  require2fa: true,
  exportAuditLogs: true,
  restrictExternalInvites: false,
  pendingAccessRequests: 0,
  policyViolations: 0,
};

function readControlsSync(): Controls {
  try {
    if (!fs.existsSync(CONTROLS_FILE)) return defaultControls;
    const parsed = JSON.parse(fs.readFileSync(CONTROLS_FILE, 'utf-8')) as Partial<Controls>;
    return {
      ...defaultControls,
      ...parsed,
      pendingAccessRequests: defaultControls.pendingAccessRequests,
      policyViolations: defaultControls.policyViolations,
    };
  } catch {
    return defaultControls;
  }
}

async function saveControls(controls: Controls) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(CONTROLS_FILE, JSON.stringify(controls, null, 2), 'utf-8');
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const denial = await requireAdmin(session.user.id);
  if (denial) {
    return NextResponse.json({ error: denial.error }, { status: denial.status });
  }

  const controls = readControlsSync();
  const pendingAccessRequests = await prisma.connection.count({ where: { status: 'PENDING' } });

  return NextResponse.json({
    ...controls,
    pendingAccessRequests,
    policyViolations: 0,
  });
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const denial = await requireAdmin(session.user.id);
  if (denial) {
    return NextResponse.json({ error: denial.error }, { status: denial.status });
  }

  const body = await req.json().catch(() => ({}));
  const nextControls: Controls = {
    ...readControlsSync(),
    require2fa: body?.require2fa ?? defaultControls.require2fa,
    exportAuditLogs: body?.exportAuditLogs ?? defaultControls.exportAuditLogs,
    restrictExternalInvites: body?.restrictExternalInvites ?? defaultControls.restrictExternalInvites,
    pendingAccessRequests: 0,
    policyViolations: 0,
  };

  await saveControls(nextControls);

  const pendingAccessRequests = await prisma.connection.count({ where: { status: 'PENDING' } });
  return NextResponse.json({
    ...nextControls,
    pendingAccessRequests,
    policyViolations: 0,
  });
}
