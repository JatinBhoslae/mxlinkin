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

function alertsEnabled(filters: FiltersShape): boolean {
  return Boolean(filters.__alertsEnabled)
}

function publicFilters(filters: FiltersShape): FiltersShape {
  const clone = { ...filters }
  delete clone.__alertsEnabled
  return clone
}

function toSavedSearchPayload(search: { id: string; name: string; filters: unknown; createdAt: Date; updatedAt: Date }) {
  const filters = toFilters(search.filters)
  return {
    id: search.id,
    name: search.name,
    filters: publicFilters(filters),
    alertsEnabled: alertsEnabled(filters),
    resultCount: 0,
    newLeadsSinceLast: 0,
    lastRunAt: search.updatedAt,
    createdAt: search.createdAt,
  }
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const searches = await prisma.salesSearch.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(searches.map(toSavedSearchPayload))
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  if (!body?.name || typeof body.name !== 'string') {
    return NextResponse.json({ error: 'name is required' }, { status: 400 })
  }

  const baseFilters = toFilters(body.filters)
  const filters = {
    ...baseFilters,
    __alertsEnabled: Boolean(body.alertsEnabled),
  }

  const created = await prisma.salesSearch.create({
    data: {
      userId: session.user.id,
      name: body.name.trim(),
      filters: filters as Prisma.InputJsonValue,
    },
  })

  return NextResponse.json(toSavedSearchPayload(created), { status: 201 })
}
