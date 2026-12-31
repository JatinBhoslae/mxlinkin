import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function PUT(
  _req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { jobId } = await params
  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { posterId: true } })
  if (!job || job.posterId !== session.user.id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
  }

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: { status: 'CLOSED', closedAt: new Date() },
    select: { id: true, status: true, closedAt: true },
  })

  return NextResponse.json({ success: true, job: updated })
}
