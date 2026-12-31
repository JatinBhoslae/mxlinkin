export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latencyMs = Date.now() - start;

    const mem = process.memoryUsage();

    return NextResponse.json({
      status: 'ok',
      version: '1.0.0',
      environment: process.env.NODE_ENV ?? 'development',
      uptime: process.uptime(),
      db: { status: 'ok', latencyMs },
      memory: {
        heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 100) / 100,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'unknown';
    return NextResponse.json({ status: 'error', message }, { status: 500 });
  }
}
