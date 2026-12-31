import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_DIR = path.join(process.cwd(), '.runtime');
const PAYMENT_METHODS_FILE = path.join(RUNTIME_DIR, 'payment-methods.json');

type RuntimePaymentMethod = {
  id: string;
  userId: string;
  type: 'card' | 'upi' | 'bankAccount' | 'paypal';
  last4: string;
  brand?: string;
  holderName?: string;
  expMonth?: number;
  expYear?: number;
  isDefault: boolean;
};

function readAllMethods(): RuntimePaymentMethod[] {
  try {
    if (!fs.existsSync(PAYMENT_METHODS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(PAYMENT_METHODS_FILE, 'utf-8')) as RuntimePaymentMethod[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveAllMethods(methods: RuntimePaymentMethod[]) {
  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true });
  await fs.promises.writeFile(PAYMENT_METHODS_FILE, JSON.stringify(methods, null, 2), 'utf-8');
}

function sanitizeLast4(input?: string) {
  if (!input) return '0000';
  const digits = input.replace(/\D/g, '');
  return digits.slice(-4).padStart(4, '0');
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const methods = readAllMethods().filter((method) => method.userId === userId);
  return NextResponse.json(methods);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const body = await req.json().catch(() => ({}));
  const type = (body?.type ?? 'card') as RuntimePaymentMethod['type'];
  const allowedTypes = new Set(['card', 'upi', 'bankAccount', 'paypal']);
  if (!allowedTypes.has(type)) {
    return NextResponse.json({ error: 'Invalid payment method type' }, { status: 400 });
  }

  const methods = readAllMethods();
  const userMethods = methods.filter((method) => method.userId === userId);
  const isFirst = userMethods.length === 0;

  const next: RuntimePaymentMethod = {
    id: crypto.randomUUID(),
    userId,
    type,
    last4: sanitizeLast4(body?.number),
    brand: body?.brand ?? (type === 'card' ? 'Card' : undefined),
    holderName: body?.holderName,
    expMonth: typeof body?.expMonth === 'number' ? body.expMonth : undefined,
    expYear: typeof body?.expYear === 'number' ? body.expYear : undefined,
    isDefault: isFirst,
  };

  methods.push(next);
  await saveAllMethods(methods);

  return NextResponse.json(next, { status: 201 });
}
