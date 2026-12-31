import { auth } from '@/lib/api-auth';
import { NextResponse } from 'next/server';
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

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const { id } = await params;
  const methods = readAllMethods();
  const target = methods.find((method) => method.id === id && method.userId === userId);
  if (!target) {
    return NextResponse.json({ error: 'Payment method not found' }, { status: 404 });
  }

  const updated = methods.map((method) => {
    if (method.userId !== userId) return method;
    return { ...method, isDefault: method.id === id };
  });

  await saveAllMethods(updated);
  return NextResponse.json({ success: true });
}
