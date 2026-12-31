import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma, CourseLevel } from '@prisma/client'

// GET /api/learning/courses - list and search courses
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    const levelParam = searchParams.get('level')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    const where: Prisma.CourseWhereInput = {}

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } }
      ]
    }

    if (levelParam && ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'].includes(levelParam)) {
      where.level = levelParam as CourseLevel
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          level: true,
          duration: true,
          instructor: { select: { id: true, name: true, image: true } },
          _count: { select: { enrollments: true } }
        },

        take: limit,
        skip: offset
      }),
      prisma.course.count({ where }),
    ])

    return NextResponse.json({ courses, total })
  } catch (error) {
    console.error('Course list error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch courses' },
        { status: 500 })
  }
}

// POST /api/learning/courses - create a new course (instructor only)
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { title, description, level, category, duration } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 })
    }

    const course = await prisma.course.create({
      data: {
        title,
        description,
        level: level || 'BEGINNER',
        category,
        duration,
        instructorId: session.user.id
      },
      include: {
        instructor: { select: { id: true, name: true, image: true } }
      }
    });

    return NextResponse.json(course, { status: 201 })
  } catch (error) {
    console.error('Course creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create course' },
        { status: 500 })
  }
}
