// QA remediation: notification status updates and navigation.
import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ notificationId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { notificationId } = await params
  await prisma.notification.deleteMany({
    where: { id: notificationId, userId: session.user.id },
  })

  return NextResponse.json({ success: true })
}

// QA remediation (PATCH): notification status updates and navigation.
export async function PATCH(req: Request, { params }: { params: Promise<{ notificationId: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { notificationId } = await params
  const body = await req.json().catch(() => null)
  if (typeof body?.read !== 'boolean') return NextResponse.json({ error: 'read must be boolean' }, { status: 400 })
  const result = await prisma.notification.updateMany({ where: { id: notificationId, userId: session.user.id }, data: { read: body.read } })
  if (!result.count) return NextResponse.json({ error: 'Notification not found' }, { status: 404 })
  return NextResponse.json({ success: true })
}
