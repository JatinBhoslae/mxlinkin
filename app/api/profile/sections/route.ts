// API endpoint for getting profile sections
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { Prisma } from '@prisma/client'

interface ProfileSection {
  id: string
  name: string
  type: string
  order: number
  isVisible: boolean
  icon: string
}

const DEFAULT_SECTIONS: ProfileSection[] = [
  { id: 'about', name: 'About', type: 'about', order: 0, isVisible: true, icon: '👤' },
  { id: 'experience', name: 'Experience', type: 'experience', order: 1, isVisible: true, icon: '💼' },
  { id: 'education', name: 'Education', type: 'education', order: 2, isVisible: true, icon: '🎓' },
  { id: 'skills', name: 'Skills', type: 'skills', order: 3, isVisible: true, icon: '⚡' },
  { id: 'certifications', name: 'Certifications', type: 'certifications', order: 4, isVisible: true, icon: '🏆' },
  { id: 'languages', name: 'Languages', type: 'languages', order: 5, isVisible: true, icon: '🗣️' },
  { id: 'projects', name: 'Projects', type: 'projects', order: 6, isVisible: true, icon: '🚀' },
  { id: 'publications', name: 'Publications', type: 'publications', order: 7, isVisible: true, icon: '📰' },
  { id: 'patents', name: 'Patents', type: 'patents', order: 8, isVisible: true, icon: '🔬' },
  { id: 'volunteer', name: 'Volunteer', type: 'volunteer', order: 9, isVisible: true, icon: '🤝' },
  { id: 'honors', name: 'Honors', type: 'honors', order: 10, isVisible: true, icon: '⭐' }
]

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    // Get profile settings
    let settings = await prisma.profileSettings.findUnique({
      where: { userId: session.user.id }
    })

    // If no settings exist, create default ones
    if (!settings) {
      settings = await prisma.profileSettings.create({
        data: {
          userId: session.user.id,
          sectionOrder: DEFAULT_SECTIONS as unknown as Prisma.InputJsonValue
        }
      })
    }

    // Get section order from settings or use defaults
    const sectionOrder = (settings.sectionOrder as unknown as ProfileSection[]) || DEFAULT_SECTIONS

    return NextResponse.json(sectionOrder)
  } catch (error) {
    console.error('Failed to fetch profile sections:', error)
    return NextResponse.json(
        { error: 'Failed to fetch sections' },
        { status: 500 }
      )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { sections } = await req.json()

    if (!Array.isArray(sections)) {
      return NextResponse.json(
        { error: 'Sections must be an array' },
        { status: 400 }
      )
    }

    // Update or create profile settings
    const settings = await prisma.profileSettings.upsert({
      where: { userId: session.user.id },
      update: {
        sectionOrder: sections as unknown as Prisma.InputJsonValue,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        sectionOrder: sections as unknown as Prisma.InputJsonValue
      }
    })

    console.log(`[ProfileSettings] Updated section order for user ${session.user.id}`)

    return NextResponse.json({
      success: true,
      sections: settings.sectionOrder
    })
  } catch (error) {
    console.error('Failed to update profile sections:', error)
    return NextResponse.json(
        { error: 'Failed to update sections' },
        { status: 500 }
      )
  }
}
