// Manage individual message template
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ templateId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { templateId } = await params;

  const template = await prisma.messageTemplate.findUnique({
    where: { id: templateId }
  });

  if (!template) {
    return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 });
  }

  if (template.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  return NextResponse.json(template);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ templateId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { templateId } = await params;
  const { name, subject, content, category, variables } = await req.json();

  const template = await prisma.messageTemplate.findUnique({
    where: { id: templateId }
  });

  if (!template) {
    return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 });
  }

  if (template.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  const updated = await prisma.messageTemplate.update({
    where: { id: templateId },
    data: {
      name: name || template.name,
      content: content || template.content,
      category,
      variables
    }
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ templateId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { templateId } = await params;

  const template = await prisma.messageTemplate.findUnique({
    where: { id: templateId }
  });

  if (!template) {
    return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 });
  }

  if (template.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  await prisma.messageTemplate.delete({
    where: { id: templateId }
  });

  return NextResponse.json({ success: true });
}
