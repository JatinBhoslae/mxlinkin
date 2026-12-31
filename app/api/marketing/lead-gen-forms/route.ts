// Lead Gen Forms API - Create and manage lead generation forms
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createLeadGenFormSchema = z.object({
  title: z.string().min(1),
  companyId: z.string(),
  postId: z.string().optional(),
  fields: z.array(z.object({
    name: z.string(),
    type: z.string(),
    required: z.boolean().optional()
  })),
  submitText: z.string().optional(),
  thankYouMessage: z.string().optional()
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
    const data = createLeadGenFormSchema.parse(body);

    const leadGenForm = await prisma.leadGenForm.create({
      data: {
        title: data.title,
        companyId: data.companyId,
        postId: data.postId,
        fields: JSON.stringify(data.fields),
        submitText: data.submitText || 'Submit',
        thankYouMessage: data.thankYouMessage || 'Thank you for your submission!'
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      form: leadGenForm
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating lead gen form:', error);
    return NextResponse.json(
        { error: 'Failed to create form' },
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

    const where: any = {};
    if (companyId) where.companyId = companyId;

    const forms = await prisma.leadGenForm.findMany({
      where,
      include: {
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true
          }
        },
        _count: {
          select: {
            submissions: true
          }
        }
      },

      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ 
      success: true, 
      forms 
    });
  } catch (error) {
    console.error('Error fetching lead gen forms:', error);
    return NextResponse.json(
        { error: 'Failed to fetch forms' },
        { status: 500 });
  }
}
