import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

function inferDepartment(title: string): string {
  const lower = title.toLowerCase()
  if (lower.includes('engineer') || lower.includes('developer') || lower.includes('software')) return 'Engineering'
  if (lower.includes('product')) return 'Product'
  if (lower.includes('design')) return 'Design'
  if (lower.includes('market')) return 'Marketing'
  if (lower.includes('sales') || lower.includes('account executive')) return 'Sales'
  if (lower.includes('finance') || lower.includes('accounting')) return 'Finance'
  if (lower.includes('hr') || lower.includes('human resources') || lower.includes('recruit')) return 'Human Resources'
  if (lower.includes('legal') || lower.includes('counsel')) return 'Legal'
  if (lower.includes('operat')) return 'Operations'
  if (lower.includes('data') || lower.includes('analytics') || lower.includes('scientist')) return 'Data & Analytics'
  if (lower.includes('chief') || lower.includes('president') || lower.includes(' vp ') || lower.includes('director')) return 'Leadership'
  if (lower.includes('manager')) return 'Management'
  if (lower.includes('support') || lower.includes('customer success')) return 'Customer Success'
  return 'General'
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const companyId = searchParams.get('companyId')

  if (!companyId) {
    return NextResponse.json({ error: 'Company ID required' }, { status: 400 })
  }

  try {
    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { id: true, name: true },
    })

    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }

    const profiles = await prisma.profile.findMany({
      where: {
        experiences: {
          some: {
            company: { contains: company.name, mode: 'insensitive' },
            isCurrent: true,
          },
        },
      },
      select: {
        userId: true,
        headline: true,
        customUrl: true,
        user: {
          select: { id: true, name: true, image: true },
        },
        experiences: {
          where: {
            company: { contains: company.name, mode: 'insensitive' },
            isCurrent: true,
          },
          select: { title: true },
          take: 1,
        },
      },
    })

    const employees = profiles.map((profile) => {
      const currentTitle = profile.experiences[0]?.title ?? profile.headline ?? ''
      return {
        id: profile.user.id,
        name: profile.user.name ?? '',
        image: profile.user.image ?? null,
        title: currentTitle,
        department: currentTitle ? inferDepartment(currentTitle) : 'General',
        profileUrl: `/profile/${profile.customUrl ?? profile.userId}`,
      }
    })

    return NextResponse.json({
      company: { id: company.id, name: company.name },
      employees,
      totalCount: employees.length,
    })
  } catch (error) {
    console.error('Org chart fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch org chart' }, { status: 500 })
  }
}
