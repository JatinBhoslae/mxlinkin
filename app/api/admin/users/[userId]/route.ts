import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/admin-rbac'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const rbac = await requireAdmin(session.user.id)
    if (rbac) {
      return NextResponse.json(
        { error: rbac.error },
        { status: rbac.status })
    }

    const { userId } = await params

    const body = await req.json()
    const { isSuspended } = body

    if (typeof isSuspended !== 'boolean') {
      return NextResponse.json(
        { error: 'Invalid isSuspended value' },
        { status: 400 })
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        status: isSuspended ? 'SUSPENDED' : 'ACTIVE'
      }
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}
