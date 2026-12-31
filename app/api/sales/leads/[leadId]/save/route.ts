import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ leadId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { leadId } = await params

  const existingByLeadId = await prisma.lead.findFirst({
    where: { id: leadId, savedById: session.user.id },
    select: { id: true },
  })

  if (existingByLeadId) {
    return NextResponse.json({ saved: true, id: existingByLeadId.id })
  }

  const user = await prisma.user.findUnique({
    where: { id: leadId },
    select: { id: true },
  })

  if (!user) {
    return NextResponse.json({ error: 'Lead target not found' }, { status: 404 })
  }

  const created = await prisma.lead.create({
    data: {
      userId: user.id,
      savedById: session.user.id,
      status: 'new',
      tags: [],
      score: 0,
      scoreGrade: 'C',
      priority: 'low',
      lastScoredAt: new Date(),
    },
    select: { id: true },
  })

  return NextResponse.json({ saved: true, id: created.id })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ leadId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { leadId } = await params
  await prisma.lead.deleteMany({
    where: {
      savedById: session.user.id,
      OR: [{ id: leadId }, { userId: leadId }],
    },
  })

  return NextResponse.json({ saved: false })
}
