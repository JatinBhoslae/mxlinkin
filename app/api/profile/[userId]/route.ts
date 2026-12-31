// QA remediation: profile input validation and visibility.
import { viewerPrivacy } from '@/lib/qa-privacy'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// QA remediation (GET): profile input validation and visibility.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId: rawUserId } = await params
    const session = await auth()
    const currentUserId = session?.user?.id ?? null

    // Support '/profile/me' — resolve to the current user's ID
    const userId = rawUserId === 'me'
      ? (currentUserId ?? rawUserId)
      : rawUserId

    if (rawUserId === 'me' && !currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // QA: reject restricted profiles before retrieving personal fields.
    const access = await viewerPrivacy(userId,currentUserId)
    if (!access.canView) return NextResponse.json({error:"This profile is restricted."},{status:403})
    // Fetch user profile with all related data
    const profile = await prisma.profile.findFirst({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            createdAt: true,
          },
        },
        educations: {
          orderBy: { endDate: 'desc' },
        },
        experiences: {
          orderBy: { endDate: 'desc' },
        },
        skills: {
          select: {
            id: true,
            name: true,
          },
        },
        certifications: {
          orderBy: { issueDate: 'desc' },
        },
        volunteers: {
          orderBy: { endDate: 'desc' },
        },
        projects: {
          orderBy: { endDate: 'desc' },
        },
        publications: {
          orderBy: { publicationDate: 'desc' },
        },
        patents: {
          orderBy: { issueDate: 'desc' },
        },
        honors: {
          orderBy: { issueDate: 'desc' },
        },
      },
    })

    // Fetch connection status between current user and this user
    const canResolveConnection = Boolean(currentUserId) && userId !== currentUserId
    const connectionStatus = canResolveConnection
      ? await prisma.connection.findFirst({
          where: {
            OR: [
              { fromUserId: currentUserId!, toUserId: userId },
              { fromUserId: userId, toUserId: currentUserId! },
            ],
          },
          select: { status: true },
        })
      : null

    const isOwnProfile = Boolean(currentUserId) && userId === currentUserId

    const privacy = access.settings
    const connectionCount = isOwnProfile || (privacy?.showConnectionsToOthers !== false && access.allows(access.extra.connectionsVisibility)) ? await prisma.connection.count({ where: { status: 'ACCEPTED', OR: [{ fromUserId: userId }, { toUserId: userId }] } }) : null

    if (!profile) {
      // Return basic user info if profile doesn't exist yet
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          image: true,
          createdAt: true,
        },
      })

      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        user: {
          ...user,
          image: access.allows(access.extra.photoVisibility) ? user.image : null,
          email: isOwnProfile ? (session?.user?.email || null) : null,
        },
        profile: null,
        educations: [],
        experiences: [],
        skills: [],
        certifications: [],
        volunteers: [],
        projects: [],
        publications: [],
        patents: [],
        honors: [],
        languages: [],
        recommendations: [],
        featured: [],
        courses: [],
        organizations: [],
        causes: [],
        sectionOrder: null,
        connectionStatus: connectionStatus?.status || null,
      connectionCount,
        isOwnProfile,
      }, {
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }

    const [languages, recommendations, featured, courses] = await Promise.all([
      prisma.profileLanguage.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.recommendation.findMany({
        where: { receiverId: userId },
        include: {
          giver: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.post.findMany({
        where: { authorId: userId, ...(access.own?{}:access.connected?{visibility:{in:["PUBLIC","CONNECTIONS"]}}:{visibility:"PUBLIC"}),groupId:null },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          content: true,
          createdAt: true,
        },
      }),
      prisma.courseEnrollment.findMany({
        where: { userId },
        orderBy: { enrolledAt: 'desc' },
        take: 5,
        select: {
          id: true,
          enrolledAt: true,
          completedAt: true,
          course: {
            select: {
              id: true,
              title: true,
              category: true,
              level: true,
            },
          },
        },
      }),
    ])

    const organizations = Array.from(
      new Set(
        [
          ...profile.experiences.map((experience) => experience.company).filter(Boolean),
          ...profile.volunteers.map((volunteer) => volunteer.organization).filter(Boolean),
        ]
      )
    )

    const causes = Array.from(
      new Set(profile.volunteers.map((volunteer) => volunteer.cause).filter(Boolean))
    )

    const profileSettings = await prisma.profileSettings.findUnique({
      where: { userId },
      select: { sectionOrder: true },
    })

    return NextResponse.json({
      user: {
        ...profile.user,
        image: access.allows(access.extra.photoVisibility) ? profile.user.image : null,
        email: isOwnProfile ? (session?.user?.email || null) : (access.allows(access.extra.emailVisibility) ? profile.contactEmail || null : null),
      },
      profile: {
        id: profile.id,
        headline: profile.headline,
        pronouns: profile.pronouns,
        bio: profile.bio,
        about: profile.about,
        location: access.allows(access.extra.locationVisibility) ? profile.location : null,
        industry: profile.industry,
        currentPosition: profile.currentPosition,
        company: profile.company,
        website: profile.website,
        contactEmail: access.allows(access.extra.emailVisibility) ? profile.contactEmail : null,
        contactPhone: access.allows(access.extra.phoneVisibility) ? profile.contactPhone : null,
        instantMessaging: profile.instantMessaging,
        address: access.allows(access.extra.locationVisibility) ? profile.address : null,
        city: access.allows(access.extra.locationVisibility) ? profile.city : null,
        state: access.allows(access.extra.locationVisibility) ? profile.state : null,
        country: access.allows(access.extra.locationVisibility) ? profile.country : null,
        zipCode: access.allows(access.extra.locationVisibility) ? profile.zipCode : null,
        birthday: access.allows(access.extra.birthdayVisibility) ? profile.birthday : null,
        services: profile.services,
        photoUrl: access.allows(access.extra.photoVisibility) ? profile.user.image || profile.photoUrl : null,
        bannerKey: profile.bannerKey,
        customUrl: profile.customUrl,
        openToWork: profile.openToWork,
        openToWorkJobTypes: profile.openToWorkJobTypes,
        openToWorkRemote: profile.openToWorkRemote,
        openToWorkRoles: profile.openToWorkRoles,
        openToWorkLocations: profile.openToWorkLocations,
      },
      educations: profile.educations,
      experiences: access.allows(access.extra.experienceVisibility) ? profile.experiences : [],
      skills: profile.skills,
      certifications: profile.certifications,
      volunteers: profile.volunteers,
      projects: profile.projects,
      publications: profile.publications,
      patents: profile.patents,
      honors: profile.honors,
      languages,
      recommendations,
      featured,
      courses,
      organizations,
      causes,
      sectionOrder: profileSettings?.sectionOrder || null,
      connectionStatus: connectionStatus?.status || null,
      connectionCount,
      isOwnProfile,
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Error fetching profile:', error)
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}
