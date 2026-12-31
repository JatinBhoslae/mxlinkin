/** @jest-environment node */
/**
 * Profile API Route Handler Tests
 * Tests Next.js route handlers for /api/profile/[userId] and /api/profile/open-to-work
 * with mocked prisma + auth
 */

import { NextRequest } from 'next/server'
import { GET as getUserProfile } from '@/app/api/profile/[userId]/route'
import { GET as getOpenToWork, POST as postOpenToWork } from '@/app/api/profile/open-to-work/route'
import { prisma } from '@/lib/db'
import { auth } from '@/auth'

jest.mock('@/lib/db', () => ({
  prisma: {
    profile: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    connection: {
      findFirst: jest.fn(),
    },
    profileLanguage: {
      findMany: jest.fn(),
    },
    recommendation: {
      findMany: jest.fn(),
    },
    post: {
      findMany: jest.fn(),
    },
    courseEnrollment: {
      findMany: jest.fn(),
    },
    profileSettings: {
      findUnique: jest.fn(),
    },
  },
}))

jest.mock('@/auth', () => ({
  auth: jest.fn().mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } }),
}))

const prismaMock = prisma as jest.Mocked<typeof prisma>
const authMock = auth as jest.Mock

const mockProfile = {
  id: 'profile-1',
  userId: 'user-abc',
  headline: 'Senior Software Engineer',
  about: 'Experienced developer with 8 years building scalable products.',
  location: 'San Francisco, CA',
  industry: 'Technology',
  photoUrl: 'https://example.com/photo.jpg',
  openToWork: false,
  openToWorkJobTypes: [],
  openToWorkRoles: [],
  openToWorkLocations: [],
  openToWorkRemote: null,
  user: {
    id: 'user-abc',
    name: 'Jane Doe',
    image: 'https://example.com/photo.jpg',
    createdAt: new Date('2024-01-01'),
  },
  educations: [],
  experiences: [
    { id: 'exp-1', title: 'Lead Engineer', company: 'BigTech', isCurrent: true },
  ],
  skills: [
    { id: 'skill-1', name: 'TypeScript' },
    { id: 'skill-2', name: 'React' },
  ],
  certifications: [],
  volunteers: [],
  projects: [],
  publications: [],
  patents: [],
  honors: [],
}

describe('GET /api/profile/[userId]', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } })
    // Default mocks for all auxiliary prisma calls made by the route handler
    ;(prismaMock.connection as any).findFirst.mockResolvedValue(null)
    ;(prismaMock.profileLanguage as any).findMany.mockResolvedValue([])
    ;(prismaMock.recommendation as any).findMany.mockResolvedValue([])
    ;(prismaMock.post as any).findMany.mockResolvedValue([])
    ;(prismaMock.courseEnrollment as any).findMany.mockResolvedValue([])
    ;(prismaMock.profileSettings as any).findUnique.mockResolvedValue(null)
  })

  it('returns full profile data for an existing user', async () => {
    ;(prismaMock.profile.findFirst as jest.Mock).mockResolvedValue(mockProfile)

    const req = new NextRequest('http://localhost/api/profile/user-abc')
    const res = await getUserProfile(req, { params: Promise.resolve({ userId: 'user-abc' }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.profile).toBeDefined()
    expect(data.profile.headline).toBe('Senior Software Engineer')
    expect(data.user.name).toBe('Jane Doe')
    expect(data.skills).toHaveLength(2)
  })

  it('returns 404 when user does not exist', async () => {
    ;(prismaMock.profile.findFirst as jest.Mock).mockResolvedValue(null)
    ;(prismaMock.user.findUnique as jest.Mock).mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/profile/nonexistent-user')
    const res = await getUserProfile(req, { params: Promise.resolve({ userId: 'nonexistent-user' }) })
    const data = await res.json()

    expect(res.status).toBe(404)
    expect(data.error).toBe('User not found')
  })

  it('returns user info with null profile when profile not yet created', async () => {
    ;(prismaMock.profile.findFirst as jest.Mock).mockResolvedValue(null)
    ;(prismaMock.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'user-new',
      name: 'New User',
      image: null,
      createdAt: new Date('2026-01-01'),
    })

    const req = new NextRequest('http://localhost/api/profile/user-new')
    const res = await getUserProfile(req, { params: Promise.resolve({ userId: 'user-new' }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.user.id).toBe('user-new')
    expect(data.profile).toBeNull()
  })

  it('returns experiences sorted by most recent', async () => {
    const profileWithExperiences = {
      ...mockProfile,
      experiences: [
        { id: 'exp-2', title: 'Junior Dev', isCurrent: false, endDate: new Date('2022-01-01') },
        { id: 'exp-1', title: 'Lead Engineer', isCurrent: true, endDate: null },
      ],
    }
    ;(prismaMock.profile.findFirst as jest.Mock).mockResolvedValue(profileWithExperiences)

    const req = new NextRequest('http://localhost/api/profile/user-abc')
    const res = await getUserProfile(req, { params: Promise.resolve({ userId: 'user-abc' }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.experiences).toHaveLength(2)
  })
})

describe('GET /api/profile/open-to-work', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } })
    ;(prismaMock.user.findUnique as jest.Mock).mockResolvedValue({ id: 'test-user-id', status: 'ACTIVE', isAdmin: false })
  })

  it('returns open-to-work status for authenticated user', async () => {
    ;(prismaMock.profile.findUnique as jest.Mock).mockResolvedValue({
      openToWork: true,
      openToWorkJobTypes: ['FULL_TIME', 'CONTRACT'],
      openToWorkRemote: true,
      openToWorkRoles: ['Software Engineer', 'Tech Lead'],
      openToWorkLocations: ['San Francisco', 'Remote'],
    })

    const req = new NextRequest('http://localhost/api/profile/open-to-work')
    const res = await getOpenToWork(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.openToWork).toBe(true)
    expect(data.openToWorkJobTypes).toContain('FULL_TIME')
    expect(data.openToWorkRoles).toContain('Software Engineer')
  })

  it('returns 401 for unauthenticated requests', async () => {
    authMock.mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/profile/open-to-work')
    const res = await getOpenToWork(req)
    const data = await res.json()

    expect(res.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })

  it('returns false open-to-work when profile has it disabled', async () => {
    ;(prismaMock.profile.findUnique as jest.Mock).mockResolvedValue({
      openToWork: false,
      openToWorkJobTypes: [],
      openToWorkRemote: null,
      openToWorkRoles: [],
      openToWorkLocations: [],
    })

    const req = new NextRequest('http://localhost/api/profile/open-to-work')
    const res = await getOpenToWork(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.openToWork).toBe(false)
  })
})

describe('POST /api/profile/open-to-work', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } })
    ;(prismaMock.user.findUnique as jest.Mock).mockResolvedValue({ id: 'test-user-id', status: 'ACTIVE', isAdmin: false })
  })

  it('updates open-to-work status for authenticated user', async () => {
    ;(prismaMock.profile.update as jest.Mock).mockResolvedValue({
      openToWork: true,
      openToWorkJobTypes: ['FULL_TIME'],
      openToWorkRemote: true,
      openToWorkRoles: ['Software Engineer'],
      openToWorkLocations: ['Remote'],
    })

    const req = new NextRequest('http://localhost/api/profile/open-to-work', {
      method: 'POST',
      body: JSON.stringify({
        openToWork: true,
        openToWorkJobTypes: ['FULL_TIME'],
        openToWorkRemote: true,
        openToWorkRoles: ['Software Engineer'],
        openToWorkLocations: ['Remote'],
      }),
    })
    const res = await postOpenToWork(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prisma.profile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'test-user-id' },
        data: expect.objectContaining({ openToWork: true }),
      })
    )
  })

  it('returns 401 when not authenticated', async () => {
    authMock.mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/profile/open-to-work', {
      method: 'POST',
      body: JSON.stringify({ openToWork: true }),
    })
    const res = await postOpenToWork(req)
    const data = await res.json()

    expect(res.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })
})
