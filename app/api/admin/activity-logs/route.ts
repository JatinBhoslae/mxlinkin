// Admin Activity Logs
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db'
import { isAdminSession } from '@/lib/admin-helpers'

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  if (!isAdminSession(session)) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    )
  }

  const { action, targetType, targetId, metadata } = await req.json();

  if (!action) {
    return NextResponse.json(
        { error: 'Action required' },
        { status: 400 });
  }

  // Get IP and user agent from request
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  const userAgent = req.headers.get('user-agent') || 'unknown';

  const moderationLog = await prisma.moderationLog.create({
    data: {
      moderatorId: session.user.id,
      action: action || 'REVIEWED',
      contentType: targetType || null,
      contentId: targetId || null,
      notes: metadata ? JSON.stringify(metadata) : null,
      reason: `Manual admin log from ${ip}`,
    },
    include: {
      moderator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  })

  return NextResponse.json({
    id: moderationLog.id,
    action: moderationLog.action,
    targetType: moderationLog.contentType,
    targetId: moderationLog.contentId,
    moderator: moderationLog.moderator,
    createdAt: moderationLog.createdAt,
    metadata: moderationLog.notes,
    userAgent,
    ipAddress: ip,
  });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  if (!isAdminSession(session)) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    )
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
  const skip = (page - 1) * limit;
  const actionFilter = searchParams.get('action') || undefined
  const sourceFilter = searchParams.get('source') || 'all'

  const [moderationLogs, reports, appeals, ipBans] = await Promise.all([
    sourceFilter === 'all' || sourceFilter === 'moderation'
      ? prisma.moderationLog.findMany({
          where: {
            ...(actionFilter ? { action: actionFilter as any } : {}),
          },
          include: {
            moderator: {
              select: { id: true, name: true, email: true },
            },
            targetUser: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        })
      : Promise.resolve([]),
    sourceFilter === 'all' || sourceFilter === 'reports'
      ? prisma.report.findMany({
          include: {
            reporter: { select: { id: true, name: true, email: true } },
            resolvedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        })
      : Promise.resolve([]),
    sourceFilter === 'all' || sourceFilter === 'appeals'
      ? prisma.appeal.findMany({
          include: {
            user: { select: { id: true, name: true, email: true } },
            reviewedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        })
      : Promise.resolve([]),
    sourceFilter === 'all' || sourceFilter === 'ip-bans'
      ? prisma.ipBan.findMany({
          include: {
            bannedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        })
      : Promise.resolve([]),
  ])

  const normalizedLogs = [
    ...moderationLogs.map((item) => ({
      id: item.id,
      source: 'moderation',
      action: item.action,
      actor: item.moderator,
      target: item.targetUser,
      targetType: item.contentType,
      targetId: item.contentId,
      details: item.reason || item.notes,
      createdAt: item.createdAt,
    })),
    ...reports.map((item) => ({
      id: item.id,
      source: 'reports',
      action: `REPORT_${item.status}`,
      actor: item.reporter,
      target: item.reportedUserId ? { id: item.reportedUserId } : null,
      targetType: item.contentType,
      targetId: item.contentId,
      details: item.description || item.reason,
      createdAt: item.createdAt,
    })),
    ...appeals.map((item) => ({
      id: item.id,
      source: 'appeals',
      action: `APPEAL_${item.status}`,
      actor: item.user,
      target: item.reviewedBy,
      targetType: item.contentType,
      targetId: item.contentId,
      details: item.reason,
      createdAt: item.createdAt,
    })),
    ...ipBans.map((item) => ({
      id: item.id,
      source: 'ip-bans',
      action: item.isPermanent ? 'IP_BAN_PERMANENT' : 'IP_BAN_TEMPORARY',
      actor: item.bannedBy,
      target: { ipAddress: item.ipAddress },
      targetType: 'ip_address',
      targetId: item.ipAddress,
      details: item.reason,
      createdAt: item.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const paginated = normalizedLogs.slice(skip, skip + limit)

  const total = normalizedLogs.length;

  return NextResponse.json({
    logs: paginated,
    total,
    page,
    limit,
    hasMore: skip + paginated.length < total
  });
}
