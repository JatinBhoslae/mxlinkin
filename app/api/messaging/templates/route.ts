// Message Templates - Saved templates for outreach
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

  const { name, subject, content, category, variables, action, recipientId, conversationId } = await req.json();

  // Create new template
  if (action === 'CREATE' || !action) {
    if (!name || !content) {
      return NextResponse.json(
        { error: 'Name and content required' },
        { status: 400 });
    }

    const template = await prisma.messageTemplate.create({
      data: {
        id: crypto.randomUUID(),
        userId: session.user.id,
        name,
        subject,
        content,
        category: category || 'GENERAL',
        variables: variables || []
      }
    });

    return NextResponse.json({ template });
  }

  // Use template to send message
  if (action === 'USE') {
    if (!name || !recipientId) {
      return NextResponse.json(
        { error: 'Template name and recipient required' },
        { status: 400 });
    }

    const template = await prisma.messageTemplate.findFirst({
      where: { userId: session.user.id, name }
    });

    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 });
    }

    // Create message from template
    const message = await prisma.message.create({
      data: {
        id: crypto.randomUUID(),
        conversationId: conversationId || `${session.user.id}-${recipientId}`,
        authorId: session.user.id,
        senderId: session.user.id,
        content: template.content,
        status: 'SENT'
      }
    });

    return NextResponse.json({ message });
  }

  return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');

  const where: any = { userId: session.user.id };
  if (category) where.category = category;

  const templates = await prisma.messageTemplate.findMany({
    where,
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ templates });
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { templateId, name, subject, content, category } = await req.json();

  if (!templateId) {
    return NextResponse.json(
        { error: 'Template ID required' },
        { status: 400 });
  }

  const template = await prisma.messageTemplate.update({
    where: { id: templateId },
    data: {
      name,
      content,
      category
    }
  });

  return NextResponse.json({ template });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const templateId = searchParams.get('id');

  if (!templateId) {
    return NextResponse.json(
        { error: 'Template ID required' },
        { status: 400 });
  }

  await prisma.messageTemplate.delete({
    where: { id: templateId, userId: session.user.id }
  });

  return NextResponse.json({ success: true });
}
