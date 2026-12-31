import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

type PrefFields = {
  email?: keyof Omit<any, never>
  inApp?: keyof Omit<any, never>
  push?: keyof Omit<any, never>
}

const fieldMap: Record<string, PrefFields> = {
  connection: { email: 'emailConnectionRequests', inApp: 'inAppConnectionRequests' },
  message: { email: 'emailNewMessages', inApp: 'inAppNewMessages', push: 'pushNewMessages' },
  like: { email: 'emailPostReactions', inApp: 'inAppPostReactions' },
  comment: { email: 'emailPostComments', inApp: 'inAppPostComments' },
  jobalert: { email: 'emailJobAlerts', inApp: 'inAppJobAlerts', push: 'pushJobAlerts' },
  follow: { email: 'emailGroupActivity', inApp: 'inAppGroupActivity' },
  mention: { email: 'emailGroupActivity', inApp: 'inAppGroupActivity' },
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ type: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { type } = await params
  const body = await req.json().catch(() => ({}))
  const mapping = fieldMap[type.toLowerCase()]

  const updateData: Record<string, unknown> = {}
  if (mapping?.push && typeof body.pushEnabled === 'boolean') {
    updateData[mapping.push as string] = body.pushEnabled
  }
  if (mapping?.email && typeof body.emailEnabled === 'boolean') {
    updateData[mapping.email as string] = body.emailEnabled
  }
  if (mapping?.inApp && typeof body.inAppEnabled === 'boolean') {
    updateData[mapping.inApp as string] = body.inAppEnabled
  }
  if (typeof body.frequency === 'string' && body.frequency.trim().length > 0) {
    updateData.digestFrequency = body.frequency
  }

  const preferences = await prisma.notificationPreference.upsert({
    where: { userId: session.user.id },
    update: updateData,
    create: {
      userId: session.user.id,
      ...updateData,
    },
  })

  return NextResponse.json({ success: true, preferences })
}
