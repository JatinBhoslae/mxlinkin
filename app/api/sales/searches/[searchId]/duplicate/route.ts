import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import type { Prisma } from '@prisma/client'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchId } = await params
  const body = await req.json().catch(() => ({}))

  const existing = await prisma.salesSearch.findUnique({ where: { id: searchId } })
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const duplicate = await prisma.salesSearch.create({
    data: {
      userId: session.user.id,
      name: body?.name || `${existing.name} (Copy)`,
      filters: (existing.filters || {}) as Prisma.InputJsonValue,
    },
  })

  return NextResponse.json({ success: true, data: duplicate }, { status: 201 })
}
