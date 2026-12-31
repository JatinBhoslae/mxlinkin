export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import redis from '@/lib/redis';

export async function GET() {
  const checks: { db: 'ok' | 'fail'; redis: 'ok' | 'degraded' } = {
    db: 'fail',
    redis: 'degraded',
  };

  // Check DB connectivity
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.db = 'ok';
  } catch {
    checks.db = 'fail';
  }

  // Check Redis — optional; degraded is acceptable
  try {
    await redis.ping();
    checks.redis = 'ok';
  } catch {
    checks.redis = 'degraded';
  }

  const httpStatus = checks.db === 'ok' ? 200 : 503;

  return NextResponse.json(
    {
      status: checks.db === 'ok' ? 'ready' : 'not_ready',
      checks,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
    { status: httpStatus }
  );
}
