import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'

// GET /api/courses - browse courses with filter
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    const category = searchParams.get('category')
    const level = searchParams.get('level')
    const parsedLimit = Number.parseInt(searchParams.get('limit') || '20', 10)
    const parsedOffset = Number.parseInt(searchParams.get('offset') || '0', 10)
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 20
    const offset = Number.isFinite(parsedOffset) ? Math.max(parsedOffset, 0) : 0

    const where: Prisma.CourseWhereInput = {}

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } }
      ]
    }

    if (category) {
      where.category = { contains: category, mode: 'insensitive' }
    }

    if (level && ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(level)) {
      where.level = level as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip: offset,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          level: true,
          thumbnailUrl: true,
          duration: true,
          rating: true,
          enrolled: true,
          instructor: { select: { id: true, name: true, image: true } },
          lessons: { select: { id: true }, take: 1 }
        },

        orderBy: { createdAt: 'desc' },
        take: limit
      }),
      prisma.course.count({ where }),
    ])

    return NextResponse.json({ courses, total, limit, offset })
  } catch (error) {
    console.error('Course search error:', error)
    return NextResponse.json(
        { error: 'Failed to search courses' },
        { status: 500 })
  }
}

// POST /api/courses - create new course
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { title, description, category, level, duration, thumbnailUrl } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 })
    }

    const course = await prisma.course.create({
      data: {
        title,
        description: description || null,
        category: category || null,
        level: level || 'BEGINNER',
        duration: duration || null,
        thumbnailUrl: thumbnailUrl || null,
        instructorId: session.user.id
      },

      select: {
        id: true,
        description: true,
        category: true,
        level: true,
        duration: true,
        thumbnailUrl: true,
        instructor: { select: { id: true, name: true, image: true } }
      }
    })

    return NextResponse.json(course, { status: 201 })
  } catch (error) {
    console.error('Course creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create course' },
        { status: 500 })
  }
}
