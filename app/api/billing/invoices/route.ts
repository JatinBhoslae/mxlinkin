import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const payments = await prisma.payment.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const invoices = payments.map((payment) => ({
    id: payment.id,
    invoiceNumber: `INV-${payment.id.slice(0, 8).toUpperCase()}`,
    amount: Number(payment.amount),
    currency: payment.currency,
    status:
      payment.status === 'COMPLETED'
        ? 'paid'
        : payment.status === 'FAILED'
          ? 'failed'
          : payment.status === 'REFUNDED'
            ? 'refunded'
            : 'pending',
    issuedAt: payment.createdAt,
    paidAt: payment.status === 'COMPLETED' ? payment.updatedAt : null,
    downloadUrl: null,
  }));

  return NextResponse.json(invoices);
}
