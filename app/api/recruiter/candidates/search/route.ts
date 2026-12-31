import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get('query') || ''
    const location = searchParams.get('location')
    const skills = searchParams.get('skills')?.split(',').filter(Boolean) || []
    const minExperience = searchParams.get('minExperience') ? parseInt(searchParams.get('minExperience')!) : 0
    const maxExperience = searchParams.get('maxExperience') ? parseInt(searchParams.get('maxExperience')!) : undefined
    const jobType = searchParams.get('jobType')
    const currentTitle = searchParams.get('currentTitle')
    const currentCompany = searchParams.get('currentCompany')
    const school = searchParams.get('school')
    const profileLanguage = searchParams.get('profileLanguage')
    const openToWork = searchParams.get('openToWork') === 'true'
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build Prisma where clause
    const where: any = {
      AND: [
        // Exclude the recruiter themselves
        { id: { not: session.user.id } },
        // Match on name or email if query is provided
        query
          ? {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } }
              ]
            }
          : undefined,
        // Location filter
        location
          ? {
              profile: {
                location: { contains: location, mode: 'insensitive' }
              }
            }
          : undefined,
        // Experience filter (from experiences in profile)
        minExperience > 0 || maxExperience
          ? {
              profile: {
                experiences: {
                  some: {
                    startDate: {
                      lte: new Date(
                        new Date().getFullYear() - (maxExperience || 50),
                        0,
                        1
                      )
                    }
                  }
                }
              }
            }
          : undefined,
        currentTitle
          ? {
              profile: {
                experiences: {
                  some: {
                    title: { contains: currentTitle, mode: 'insensitive' },
                    isCurrent: true
                  }
                }
              }
            }
          : undefined,
        currentCompany
          ? {
              profile: {
                experiences: {
                  some: {
                    company: { contains: currentCompany, mode: 'insensitive' },
                    isCurrent: true
                  }
                }
              }
            }
          : undefined,
        school
          ? {
              profile: {
                educations: {
                  some: {
                    school: { contains: school, mode: 'insensitive' }
                  }
                }
              }
            }
          : undefined,
        profileLanguage
          ? {
              languages: {
                some: {
                  language: { contains: profileLanguage, mode: 'insensitive' }
                }
              }
            }
          : undefined,
        openToWork
          ? {
              profile: {
                openToWork: true
              }
            }
          : undefined,
        jobType
          ? {
              profile: {
                openToWorkJobTypes: {
                  has: jobType
                }
              }
            }
          : undefined,
        skills.length > 0
          ? {
              profile: {
                skills: {
                  some: {
                    OR: skills.map((skill) => ({
                      name: {
                        contains: skill,
                        mode: 'insensitive'
                      }
                    }))
                  }
                }
              }
            }
          : undefined,
      ].filter(Boolean)
    }

    // Fetch candidates with their profiles
    const candidates = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        profile: {
          select: {
            headline: true,
            bio: true,
            location: true,
            experiences: {
              select: {
                title: true,
                company: true,
                startDate: true,
                endDate: true,
                isCurrent: true
              },

              orderBy: { startDate: 'desc' },
              take: 3
            },
            skills: {
              select: {
                name: true
              },

              take: 10
            }
          }
        }
      },
      take: limit,
      skip: offset,
      orderBy: skills.length > 0
        ? {
            profile: {
              skills: {
                _count: 'desc'
              }
            }
          }
        : { createdAt: 'desc' }
    })

    // Filter by skills if provided
    const filteredCandidates = skills.length > 0
      ? candidates.filter((candidate) => {
          const candidateSkills = candidate.profile?.skills.map((s) => s.name.toLowerCase()) || []
          return skills.some((skill) =>
            candidateSkills.some((cs) => cs.includes(skill.toLowerCase()))
          )
        })
      : candidates

    // Get total count for pagination
    const total = await prisma.user.count({ where })

    return NextResponse.json({
      candidates: filteredCandidates,
      total,
      hasMore: offset + limit < total
    })
  } catch (error) {
    console.error('Error searching candidates:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}
