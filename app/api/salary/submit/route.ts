import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const company = (body?.company || '').trim()
  const title = (body?.title || '').trim()
  const location = (body?.location || '').trim()
  const salary = Number(body?.salary)

  if (!company || !title || !location || !Number.isFinite(salary) || salary <= 0) {
    return NextResponse.json(
      { error: 'company, title, location and positive salary are required' },
      { status: 400 }
    )
  }

  const insight = await prisma.salaryInsight.create({
    data: {
      submittedBy: session.user.id,
      jobTitle: title,
      location,
      yearsExperience: 0,
      minSalary: Math.round(salary),
      maxSalary: Math.round(salary),
      currency: 'USD',
    },
  })

  return NextResponse.json({
    success: true,
    id: insight.id,
  })
}
