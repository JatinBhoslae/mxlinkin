/** @jest-environment node */
/**
 * Jobs API Route Handler Tests
 * Tests the Next.js route handlers for /api/jobs with mocked prisma + auth
 */

import { NextRequest } from 'next/server'
import { GET } from '@/app/api/jobs/route'
import { POST as saveJob } from '@/app/api/jobs/[id]/save/route'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'

jest.mock('@/lib/db', () => ({
  prisma: {
    job: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    jobApplication: {
      findMany: jest.fn(),
    },
    savedJob: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}))

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn().mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } }),
}))

const prismaMock = prisma as jest.Mocked<typeof prisma>
const authMock = auth as jest.Mock

const mockJobs = [
  {
    id: 'job-1',
    title: 'Software Engineer',
    company: 'Tech Corp',
    location: 'San Francisco, CA',
    employmentType: 'FULL_TIME',
    jobType: 'HYBRID',
    description: 'Great role for engineers',
    salaryMin: 120000,
    salaryMax: 180000,
    salaryCurrency: 'USD',
    requiredSkills: ['React', 'Node.js'],
    createdAt: new Date('2026-01-01'),
    poster: { id: 'poster-1', name: 'HR Manager', image: null },
    _count: { applications: 5 },
  },
  {
    id: 'job-2',
    title: 'Senior Engineer',
    company: 'Startup Inc',
    location: 'Remote',
    employmentType: 'FULL_TIME',
    jobType: 'REMOTE',
    description: 'Senior engineering position',
    salaryMin: 160000,
    salaryMax: 220000,
    salaryCurrency: 'USD',
    requiredSkills: ['TypeScript', 'AWS'],
    createdAt: new Date('2026-01-02'),
    poster: { id: 'poster-2', name: 'CTO', image: null },
    _count: { applications: 12 },
  },
]

describe('GET /api/jobs', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } })
  })

  it('returns a list of open jobs', async () => {
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue(mockJobs)
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(2)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/jobs')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.jobs).toHaveLength(2)
    expect(data.total).toBe(2)
    expect(data.jobs[0].id).toBe('job-1')
    expect(data.jobs[0].applicationCount).toBe(5)
  })

  it('returns filtered jobs when query param provided', async () => {
    const engineerJobs = mockJobs.filter(j => j.title.includes('Engineer'))
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue(engineerJobs)
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(engineerJobs.length)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/jobs?q=engineer')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.jobs.every((j: any) => j.title.toLowerCase().includes('engineer'))).toBe(true)
    // Verify prisma was called with the keyword filter
    expect(prisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ title: expect.objectContaining({ contains: 'engineer' }) })
          ])
        })
      })
    )
  })

  it('marks user application status on returned jobs', async () => {
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue(mockJobs)
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(2)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([
      { jobId: 'job-1', status: 'APPLIED' },
    ])

    const req = new NextRequest('http://localhost/api/jobs')
    const res = await GET(req)
    const data = await res.json()

    const appliedJob = data.jobs.find((j: any) => j.id === 'job-1')
    expect(appliedJob.userApplicationStatus).toBe('APPLIED')
    expect(data.jobs.find((j: any) => j.id === 'job-2').userApplicationStatus).toBeNull()
  })

  it('returns 500 on database error', async () => {
    ;(prismaMock.job.findMany as jest.Mock).mockRejectedValue(new Error('DB connection failed'))
    ;(prismaMock.job.count as jest.Mock).mockRejectedValue(new Error('DB connection failed'))

    const req = new NextRequest('http://localhost/api/jobs')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(500)
    expect(data.error).toBeDefined()
  })

  it('returns jobs without application status for unauthenticated users', async () => {
    authMock.mockResolvedValue(null)
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue(mockJobs)
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(2)

    const req = new NextRequest('http://localhost/api/jobs')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.jobs).toHaveLength(2)
    // No application lookup for unauthenticated users
    expect(prisma.jobApplication.findMany).not.toHaveBeenCalled()
  })
})

describe('POST /api/jobs/[id]/save', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } })
  })

  it('saves a job for the authenticated user', async () => {
    ;(prismaMock.job.findUnique as jest.Mock).mockResolvedValue({ id: 'job-1' })
    ;(prismaMock.savedJob.upsert as jest.Mock).mockResolvedValue({ id: 'saved-1', jobId: 'job-1', userId: 'test-user-id' })

    const req = new NextRequest('http://localhost/api/jobs/job-1/save', {
      method: 'POST',
      body: JSON.stringify({ save: true }),
    })
    const res = await saveJob(req, { params: Promise.resolve({ id: 'job-1' }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.saved).toBe(true)
    expect(prisma.savedJob.upsert).toHaveBeenCalled()
  })

  it('unsaves a job for the authenticated user', async () => {
    ;(prismaMock.job.findUnique as jest.Mock).mockResolvedValue({ id: 'job-1' })
    ;(prismaMock.savedJob.deleteMany as jest.Mock).mockResolvedValue({ count: 1 })

    const req = new NextRequest('http://localhost/api/jobs/job-1/save', {
      method: 'POST',
      body: JSON.stringify({ save: false }),
    })
    const res = await saveJob(req, { params: Promise.resolve({ id: 'job-1' }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.saved).toBe(false)
    expect(prisma.savedJob.deleteMany).toHaveBeenCalled()
  })

  it('returns 401 for unauthenticated users', async () => {
    authMock.mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/jobs/job-1/save', {
      method: 'POST',
      body: JSON.stringify({ save: true }),
    })
    const res = await saveJob(req, { params: Promise.resolve({ id: 'job-1' }) })
    const data = await res.json()

    expect(res.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })

  it('returns 404 when job does not exist', async () => {
    ;(prismaMock.job.findUnique as jest.Mock).mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/jobs/nonexistent/save', {
      method: 'POST',
      body: JSON.stringify({ save: true }),
    })
    const res = await saveJob(req, { params: Promise.resolve({ id: 'nonexistent' }) })
    const data = await res.json()

    expect(res.status).toBe(404)
    expect(data.error).toBe('Job not found')
  })
})

describe('GET /api/jobs (search by keyword)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'test-user-id', email: 'test@test.com' } })
  })

  it('returns jobs matching search query', async () => {
    const engineerJobs = [mockJobs[0]]
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue(engineerJobs)
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(1)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/jobs?q=Software+Engineer')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.jobs).toHaveLength(1)
    expect(data.jobs[0].title).toContain('Software Engineer')
  })

  it('applies location filter', async () => {
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue([mockJobs[0]])
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(1)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/jobs?location=San+Francisco')
    const res = await GET(req)
    await res.json()

    expect(prisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          location: expect.objectContaining({ contains: 'San Francisco' })
        })
      })
    )
  })

  it('applies employmentType filter', async () => {
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue(mockJobs)
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(2)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/jobs?employmentType=FULL_TIME')
    const res = await GET(req)
    await res.json()

    expect(prisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ employmentType: 'FULL_TIME' })
      })
    )
  })

  it('respects pagination params', async () => {
    ;(prismaMock.job.findMany as jest.Mock).mockResolvedValue([mockJobs[1]])
    ;(prismaMock.job.count as jest.Mock).mockResolvedValue(2)
    ;(prismaMock.jobApplication.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/jobs?limit=1&offset=1')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.limit).toBe(1)
    expect(data.offset).toBe(1)
    expect(data.total).toBe(2)
    expect(prisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 1, take: 1 })
    )
  })
})
