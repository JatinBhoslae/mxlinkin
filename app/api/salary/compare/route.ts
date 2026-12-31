import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

async function medianFor(role: string, location: string) {
  const aggregate = await prisma.salaryInsight.aggregate({
    where: {
      jobTitle: { contains: role, mode: 'insensitive' },
      location: { contains: location, mode: 'insensitive' },
    },
    _avg: { minSalary: true, maxSalary: true },
  })

  const minAverage = aggregate._avg.minSalary ?? 0
  const maxAverage = aggregate._avg.maxSalary ?? 0
  return Math.round((minAverage + maxAverage) / 2)
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const role = (searchParams.get('role') || '').trim()
  const fromLocation = (searchParams.get('fromLocation') || '').trim()
  const toLocation = (searchParams.get('toLocation') || '').trim()

  if (!role || !fromLocation || !toLocation) {
    return NextResponse.json(
      { error: 'role, fromLocation, and toLocation are required' },
      { status: 400 }
    )
  }

  const [fromMedian, toMedian] = await Promise.all([
    medianFor(role, fromLocation),
    medianFor(role, toLocation),
  ])

  return NextResponse.json({
    role,
    fromLocation,
    toLocation,
    fromMedian,
    toMedian,
    currency: 'USD',
  })
}
