import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

type FiltersShape = Record<string, unknown>

function toFilters(value: unknown): FiltersShape {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as FiltersShape)
    : {}
}

function toPayload(search: { id: string; name: string; filters: unknown; createdAt: Date; updatedAt: Date }) {
  const filters = toFilters(search.filters)
  const clone = { ...filters }
  delete clone.__alertsEnabled

  return {
    id: search.id,
    name: search.name,
    filters: clone,
    alertsEnabled: Boolean(filters.__alertsEnabled),
    resultCount: 0,
    newLeadsSinceLast: 0,
    lastRunAt: search.updatedAt,
    createdAt: search.createdAt,
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> },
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

  const nextFilters = toFilters(existing.filters)
  if (body.filters && typeof body.filters === 'object') {
    Object.assign(nextFilters, body.filters as FiltersShape)
  }
  if (typeof body.alertsEnabled === 'boolean') {
    nextFilters.__alertsEnabled = body.alertsEnabled
  }

  const updated = await prisma.salesSearch.update({
    where: { id: searchId },
    data: {
      name: typeof body.name === 'string' && body.name.trim().length > 0 ? body.name.trim() : existing.name,
      filters: nextFilters as Prisma.InputJsonValue,
    },
  })

  return NextResponse.json(toPayload(updated))
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchId } = await params
  const existing = await prisma.salesSearch.findUnique({ where: { id: searchId } })
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.salesSearch.delete({ where: { id: searchId } })
  return NextResponse.json({ success: true })
}
