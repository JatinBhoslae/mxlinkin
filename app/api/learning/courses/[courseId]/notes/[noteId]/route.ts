// Update Course Note
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateNoteSchema = z.object({
  content: z.string().min(1).optional(),
  timestamp: z.number().min(0).optional()
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; noteId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { noteId } = await params;
    const body = await req.json();
    const { content, timestamp } = updateNoteSchema.parse(body);

    // Check ownership
    const existingNote = await prisma.courseNote.findUnique({
      where: { id: noteId },
      select: { userId: true }
    });

    if (!existingNote) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 });
    }

    if (existingNote.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const note = await prisma.courseNote.update({
      where: { id: noteId },

      data: {
        content
      },
      include: {
        lesson: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      note 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating course note:', error);
    return NextResponse.json(
        { error: 'Failed to update note' },
        { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; noteId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { noteId } = await params;

    // Check ownership
    const existingNote = await prisma.courseNote.findUnique({
      where: { id: noteId },
      select: { userId: true }
    });

    if (!existingNote) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 });
    }

    if (existingNote.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.courseNote.delete({
      where: { id: noteId }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Note deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting course note:', error);
    return NextResponse.json(
        { error: 'Failed to delete note' },
        { status: 500 });
  }
}

