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

export async function DELETE(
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

  const remaining = methods.filter((method) => method.id !== id);
  const userRemaining = remaining.filter((method) => method.userId === userId);
  if (userRemaining.length > 0 && !userRemaining.some((method) => method.isDefault)) {
    userRemaining[0].isDefault = true;
  }

  await saveAllMethods(remaining);
  return NextResponse.json({ success: true });
}
