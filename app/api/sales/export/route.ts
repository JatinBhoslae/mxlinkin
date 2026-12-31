// CSV Export for Sales Navigator
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { leadIds } = await req.json();

  if (!leadIds || !Array.isArray(leadIds)) {
    return NextResponse.json(
        { error: 'Lead IDs array required' },
        { status: 400 });
  }

  // Get lead details - in a real app, this would be from a Leads table
  const users = await prisma.user.findMany({
    where: {
      id: { in: leadIds }
    },

    include: {
      profile: {
        select: {
          location: true,
          experiences: {
            where: { isCurrent: true },
            take: 1
          }
        }
      }
    }
  });

  // Generate CSV
  const headers = ['Name', 'Email', 'Current Title', 'Current Company', 'Location', 'Profile URL'];
  const rows = users.map(user => [
    user.name || '',
    user.email || '',
    user.profile?.experiences[0]?.title || '',
    user.profile?.experiences[0]?.company || '',
    user.profile?.location || '',
    `https://mxlinkin.com/in/${user.id}`,
  ]);

  const csv = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

  return new NextResponse(csv, { headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="leads-export-${Date.now()}.csv"`
    }
  });
}
