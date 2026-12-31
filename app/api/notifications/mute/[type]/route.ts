import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

const fieldMap: Record<string, { email?: string; inApp?: string; push?: string }> = {
  connection: { email: 'emailConnectionRequests', inApp: 'inAppConnectionRequests' },
  message: { email: 'emailNewMessages', inApp: 'inAppNewMessages', push: 'pushNewMessages' },
  like: { email: 'emailPostReactions', inApp: 'inAppPostReactions' },
  comment: { email: 'emailPostComments', inApp: 'inAppPostComments' },
  jobalert: { email: 'emailJobAlerts', inApp: 'inAppJobAlerts', push: 'pushJobAlerts' },
  follow: { email: 'emailGroupActivity', inApp: 'inAppGroupActivity' },
  mention: { email: 'emailGroupActivity', inApp: 'inAppGroupActivity' },
}

async function updateMuted(type: string, userId: string, muted: boolean) {
  const mapping = fieldMap[type.toLowerCase()]
  const updateData: Record<string, boolean> = {}
  if (mapping?.email) updateData[mapping.email] = !muted
  if (mapping?.inApp) updateData[mapping.inApp] = !muted
  if (mapping?.push) updateData[mapping.push] = !muted

  await prisma.notificationPreference.upsert({
    where: { userId },
    update: updateData,
    create: {
      userId,
      ...updateData,
    },
  })
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ type: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { type } = await params
  await updateMuted(type, session.user.id, true)
  return NextResponse.json({ success: true, muted: true, type })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ type: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { type } = await params
  await updateMuted(type, session.user.id, false)
  return NextResponse.json({ success: true, muted: false, type })
}
