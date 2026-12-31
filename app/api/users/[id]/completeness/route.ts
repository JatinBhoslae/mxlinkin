import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: userId } = await params

    // Fetch user profile with related data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: {
          select: {
            id: true,
            headline: true,
            about: true,
            location: true,
            skills: true,
            experiences: true,
            educations: true
          }
        },
        posts: { take: 1 }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }

    // Fetch skills for this user's profile
    const skills = await prisma.skill.findMany({
      where: { profileId: user.profile?.id }
    })

    // Fetch recommendations
    const recommendations = await prisma.recommendation.findMany({
      where: { receiverId: userId }
    })

    // Calculate completeness
    const items = [
      {
        id: 'profile_photo',
        label: 'Add profile photo',
        completed: !!user.image,
        weight: 10
      }, {
          id: 'headline',
        label: 'Add headline',
        completed: !!user.profile?.headline,
        weight: 10
      }, {
          id: 'about',
        label: 'Write about section',
        completed: !!user.profile?.about && user.profile.about.length > 50,
        weight: 15
      }, {
          id: 'experience',
        label: 'Add work experience',
        completed: (user.profile?.experiences?.length || 0) > 0,
        weight: 15
      }, {
          id: 'education',
        label: 'Add education',
        completed: (user.profile?.educations?.length || 0) > 0,
        weight: 10
      }, {
          id: 'skills',
        label: 'Add at least 3 skills',
        completed: skills.length >= 3,
        weight: 15
      }, {
          id: 'location',
        label: 'Add location',
        completed: !!user.profile?.location,
        weight: 5
      }, {
          id: 'recommendations',
        label: 'Get at least 1 recommendation',
        completed: recommendations.length > 0,
        weight: 15
      }, {
          id: 'posts',
        label: 'Share a post',
        completed: user.posts.length > 0,
        weight: 5
      }
    ]

    const completedWeight = items
      .filter((item) => item.completed)
      .reduce((sum, item) => sum + item.weight, 0)
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0)
    const score = Math.round((completedWeight / totalWeight) * 100)

    return NextResponse.json({ score, items })
  } catch (error) {
    console.error('Profile completeness error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch profile completeness' },
        { status: 500 }
      )
  }
}
