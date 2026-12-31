import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const leadId = searchParams.get('leadId')

  if (!leadId) {
    return NextResponse.json({ error: 'leadId required' }, { status: 400 })
  }

  const notes = await prisma.salesNote.findMany({
    where: { leadId, userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(notes)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null) as Record<string, unknown> | null
  if (!body?.leadId || typeof body.leadId !== 'string') {
    return NextResponse.json({ error: 'leadId required' }, { status: 400 })
  }
  if (!body?.content || typeof body.content !== 'string' || !body.content.trim()) {
    return NextResponse.json({ error: 'content required' }, { status: 400 })
  }

  const note = await prisma.salesNote.create({
    data: {
      leadId: body.leadId,
      userId: session.user.id,
      content: body.content.trim(),
    },
  })

  return NextResponse.json(note, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const noteId = searchParams.get('noteId')
  if (!noteId) {
    return NextResponse.json({ error: 'noteId required' }, { status: 400 })
  }

  const existing = await prisma.salesNote.findFirst({
    where: { id: noteId, userId: session.user.id },
    select: { id: true },
  })

  if (!existing) {
    return NextResponse.json({ error: 'Note not found' }, { status: 404 })
  }

  await prisma.salesNote.delete({ where: { id: noteId } })

  return NextResponse.json({ success: true })
}
