// Bulk User Operations (Admin)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  // Check if user is admin
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true }
  });

  if (!user?.isAdmin) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  const { action, userIds, data } = await req.json();

  if (!action || !userIds || !Array.isArray(userIds)) {
    return NextResponse.json(
        { error: 'Action and user IDs required' },
        { status: 400 });
  }

  const results: any = {
    success: [],
    failed: []
  };

  switch (action) {
    case 'suspend':
      try {
        await prisma.user.updateMany({
          where: { id: { in: userIds } },
          data: { 
            status: 'SUSPENDED',
            suspensionReason: data?.reason || 'Admin suspension'
          }
        });
        results.success = userIds;
      } catch (error) {
        results.failed = userIds;
      }
      break;

    case 'unsuspend':
      try {
        await prisma.user.updateMany({
          where: { id: { in: userIds } },
          data: { 
            status: 'ACTIVE',
            suspensionReason: null
          }
        });
        results.success = userIds;
      } catch (error) {
        results.failed = userIds;
      }
      break;

    case 'delete':
      for (const userId of userIds) {
        try {
          await prisma.user.delete({
            where: { id: userId }
          });
          results.success.push(userId);
        } catch (error) {
          results.failed.push(userId);
        }
      }
      break;

    case 'message':
      if (!data?.message) {
        return NextResponse.json(
        { error: 'Message content required' },
        { status: 400 });
      }
      
      // Send admin message notification to users
      try {
        if (!session.user?.id) {
          throw new Error('User ID is required');
        }
        
        await prisma.notification.createMany({
          data: userIds.map((userId: string) => ({
            userId,
            actorId: session.user!.id,
            type: 'ADMIN_MESSAGE',
            title: data.title || 'Admin Message',
            message: data.message,
            read: false
          }))
        });
        results.success = userIds;
      } catch (error) {
        console.error('Failed to send admin messages:', error);
        results.failed = userIds;
      }
      break;

    default:
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 });
  }

  return NextResponse.json(results);
}
