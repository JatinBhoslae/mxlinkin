/** @jest-environment node */

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { GET } from '@/app/api/courses/route'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/db', () => ({
  prisma: {
    course: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}))

describe('GET /api/courses', () => {
  const prismaMock = prisma as unknown as {
    course: {
      findMany: jest.Mock
      count: jest.Mock
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
    prismaMock.course.findMany.mockResolvedValue([])
    prismaMock.course.count.mockResolvedValue(0)
  })

  it('applies category, level, search, and pagination to the course query', async () => {
    const request = new NextRequest(
      'http://localhost/api/courses?q=design&category=Design&level=BEGINNER&limit=10&offset=20',
    )

    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(prismaMock.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { title: { contains: 'design', mode: 'insensitive' } },
            { description: { contains: 'design', mode: 'insensitive' } },
          ],
          category: { contains: 'Design', mode: 'insensitive' },
          level: 'BEGINNER',
        },
        skip: 20,
        take: 10,
      }),
    )
    expect(prismaMock.course.count).toHaveBeenCalledWith({
      where: expect.objectContaining({
        category: { contains: 'Design', mode: 'insensitive' },
        level: 'BEGINNER',
      }),
    })
  })

  it('normalizes invalid pagination values', async () => {
    const request = new NextRequest('http://localhost/api/courses?limit=invalid&offset=-4')

    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(prismaMock.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 20 }),
    )
  })
})
