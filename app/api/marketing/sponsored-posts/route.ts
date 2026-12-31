// Sponsored Posts API - Promote content
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createSponsoredPostSchema = z.object({
  postId: z.string(),
  companyId: z.string(),
  budget: z.number().positive(),
  dailyBudget: z.number().positive().optional(),
  targetAudience: z.string().optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createSponsoredPostSchema.parse(body);

    // Verify post ownership
    const post = await prisma.post.findUnique({
      where: { id: data.postId },
      select: { authorId: true }
    });

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 });
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const sponsoredPost = await prisma.sponsoredPost.create({
      data: {
        postId: data.postId,
        companyId: data.companyId,
        budget: data.budget,
        dailyBudget: data.dailyBudget,
        targetAudience: data.targetAudience,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        isActive: true
      },
      include: {
        post: {
          select: {
            id: true,
            content: true,
            createdAt: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      sponsoredPost
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating sponsored post:', error);
    return NextResponse.json(
        { error: 'Failed to create sponsored post' },
        { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const companyId = searchParams.get('companyId');
    const active = searchParams.get('active') === 'true';

    const where: any = {};
    if (companyId) where.companyId = companyId;
    if (active) where.isActive = true;

    const sponsoredPosts = await prisma.sponsoredPost.findMany({
      where,
      include: {
        post: {
          select: {
            id: true,
            content: true,
            createdAt: true
          }
        },
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true
          }
        }
      },

      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ 
      success: true, 
      sponsoredPosts 
    });
  } catch (error) {
    console.error('Error fetching sponsored posts:', error);
    return NextResponse.json(
        { error: 'Failed to fetch sponsored posts' },
        { status: 500 });
  }
}
