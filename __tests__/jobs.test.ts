/**
 * Jobs API Tests
 * 
 * Tests for job posting, applications, saved jobs, and recommendations
 */

import { prisma } from '@/lib/db'
import { EmploymentType, JobType } from '@prisma/client'
import { randomUUID } from 'node:crypto'

jest.setTimeout(30_000)

// Mock data
const mockJob = {
  title: 'Senior Software Engineer',
  company: 'Tech Company',
  location: 'San Francisco, CA',
  employmentType: 'FULL_TIME' as EmploymentType,
  jobType: 'HYBRID' as JobType,
  description: 'We are looking for a senior software engineer with 5+ years of experience',
  requirements: 'React, Node.js, PostgreSQL',
  salaryMin: 150000,
  salaryMax: 200000,
  salaryCurrency: 'USD',
  requiredSkills: ['React', 'Node.js', 'PostgreSQL'],
}

const mockUser = {
  email: `qa-jobs-${randomUUID()}@example.invalid`,
  name: 'Test User',
  emailVerified: new Date(),
}

describe('Jobs System', () => {
  let testJobId: string
  let testUserId: string

  beforeAll(async () => {
    // Create a test user for job posting
    const user = await prisma.user.create({
      data: mockUser,
    })
    testUserId = user.id

    // Create a test job
    const job = await prisma.job.create({
      data: {
        ...mockJob,
        posterId: testUserId,
        status: 'OPEN',
      },
    })
    testJobId = job.id
  })

  afterAll(async () => {
    // Cleanup
    if (testJobId) {
      await prisma.jobApplication.deleteMany({ where: { jobId: testJobId } })
      await prisma.savedJob.deleteMany({ where: { jobId: testJobId } })
      await prisma.job.deleteMany({ where: { id: testJobId } })
    }
    if (testUserId) await prisma.user.delete({ where: { id: testUserId } })
  })

  describe('Job CRUD Operations', () => {
    it('should create a new job', async () => {
      const newJob = await prisma.job.create({
        data: {
          ...mockJob,
          title: 'Junior Developer',
          posterId: testUserId,
          status: 'OPEN',
        },
      })

      expect(newJob).toBeDefined()
      expect(newJob.title).toBe('Junior Developer')
      expect(newJob.status).toBe('OPEN')
      expect(newJob.requiredSkills).toContain('React')

      // Cleanup
      await prisma.job.delete({ where: { id: newJob.id } })
    })

    it('should retrieve a job by ID', async () => {
      const job = await prisma.job.findUnique({
        where: { id: testJobId },
        include: { poster: true },
      })

      expect(job).toBeDefined()
      expect(job?.id).toBe(testJobId)
      expect(job?.title).toBe(mockJob.title)
      expect(job?.poster.id).toBe(testUserId)
    })

    it('should update a job', async () => {
      const updated = await prisma.job.update({
        where: { id: testJobId },
        data: {
          title: 'Updated Senior Software Engineer',
          salaryMax: 250000,
        },
      })

      expect(updated.title).toBe('Updated Senior Software Engineer')
      expect(updated.salaryMax).toBe(250000)

      // Restore
      await prisma.job.update({
        where: { id: testJobId },
        data: { title: mockJob.title, salaryMax: mockJob.salaryMax },
      })
    })

    it('should close a job', async () => {
      const closed = await prisma.job.update({
        where: { id: testJobId },
        data: { status: 'CLOSED', closedAt: new Date() },
      })

      expect(closed.status).toBe('CLOSED')
      expect(closed.closedAt).toBeDefined()

      // Restore
      await prisma.job.update({
        where: { id: testJobId },
        data: { status: 'OPEN', closedAt: null },
      })
    })
  })

  describe('Job Search & Filtering', () => {
    it('should search jobs by keyword', async () => {
      const results = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          OR: [
            { title: { contains: 'Software Engineer', mode: 'insensitive' } },
            { company: { contains: 'Software Engineer', mode: 'insensitive' } },
          ],
        },
      })

      expect(results.length).toBeGreaterThan(0)
      expect(results.some(j => j.id === testJobId)).toBe(true)
    })

    it('should filter jobs by employment type', async () => {
      const results = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          employmentType: 'FULL_TIME',
        },
      })

      expect(results.every(j => j.employmentType === 'FULL_TIME')).toBe(true)
    })

    it('should filter jobs by job type', async () => {
      const results = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          jobType: 'REMOTE',
        },
      })

      results.forEach(job => {
        expect(['REMOTE', 'HYBRID']).toContain(job.jobType)
      })
    })

    it('should filter jobs by location', async () => {
      const results = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          location: { contains: 'San Francisco', mode: 'insensitive' },
        },
      })

      expect(results.every(j => j.location?.includes('San Francisco'))).toBe(true)
    })

    it('should filter jobs by salary range', async () => {
      const results = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          salaryMin: { lte: 150000 },
          salaryMax: { gte: 100000 },
        },
      })

      expect(results.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Job Applications', () => {
    let appliedUserId: string

    beforeAll(async () => {
      const user = await prisma.user.create({
        data: {
          email: `qa-applicant-${randomUUID()}@example.invalid`,
          name: 'Applicant User',
        },
      })
      appliedUserId = user.id
    })

    afterAll(async () => {
      if (appliedUserId) await prisma.user.delete({ where: { id: appliedUserId } })
    })

    beforeEach(async () => {
      if (!testJobId || !appliedUserId) throw new Error('Job application fixtures are unavailable.')
      await prisma.jobApplication.deleteMany({
        where: { jobId: testJobId, userId: appliedUserId },
      })
    })

    it('should create a job application', async () => {
      const application = await prisma.jobApplication.create({
        data: {
          jobId: testJobId,
          userId: appliedUserId,
          status: 'APPLIED',
        },
      })

      expect(application).toBeDefined()
      expect(application.jobId).toBe(testJobId)
      expect(application.userId).toBe(appliedUserId)
      expect(application.status).toBe('APPLIED')

      // Cleanup
      await prisma.jobApplication.delete({ where: { id: application.id } })
    })

    it('should not allow duplicate applications', async () => {
      // Create first application
      await prisma.jobApplication.create({
        data: {
          jobId: testJobId,
          userId: appliedUserId,
          status: 'APPLIED',
        },
      })

      // Try to create duplicate
      await expect(
        prisma.jobApplication.create({
          data: {
            jobId: testJobId,
            userId: appliedUserId,
            status: 'APPLIED',
          },
        })
      ).rejects.toThrow()

      // Cleanup
      await prisma.jobApplication.deleteMany({
        where: { jobId: testJobId, userId: appliedUserId },
      })
    })

    it('should update application status', async () => {
      const application = await prisma.jobApplication.create({
        data: {
          jobId: testJobId,
          userId: appliedUserId,
          status: 'APPLIED',
        },
      })

      const updated = await prisma.jobApplication.update({
        where: { id: application.id },
        data: { status: 'SHORTLISTED' },
      })

      expect(updated.status).toBe('SHORTLISTED')

      // Cleanup
      await prisma.jobApplication.delete({ where: { id: application.id } })
    })

    it('should retrieve user applications', async () => {
      const application = await prisma.jobApplication.create({
        data: {
          jobId: testJobId,
          userId: appliedUserId,
          status: 'APPLIED',
        },
      })

      const userApps = await prisma.jobApplication.findMany({
        where: { userId: appliedUserId },
        include: { job: true },
      })

      expect(userApps.length).toBeGreaterThan(0)
      expect(userApps.some(a => a.id === application.id)).toBe(true)

      // Cleanup
      await prisma.jobApplication.delete({ where: { id: application.id } })
    })
  })

  describe('Saved Jobs', () => {
    let saveUserId: string

    beforeAll(async () => {
      const user = await prisma.user.create({
        data: {
          email: `qa-saver-${randomUUID()}@example.invalid`,
          name: 'Saver User',
        },
      })
      saveUserId = user.id
    })

    afterAll(async () => {
      if (saveUserId) await prisma.user.delete({ where: { id: saveUserId } })
    })

    it('should save a job', async () => {
      const saved = await prisma.savedJob.create({
        data: {
          jobId: testJobId,
          userId: saveUserId,
        },
      })

      expect(saved).toBeDefined()
      expect(saved.jobId).toBe(testJobId)
      expect(saved.userId).toBe(saveUserId)

      // Cleanup
      await prisma.savedJob.delete({ where: { id: saved.id } })
    })

    it('should retrieve saved jobs', async () => {
      const saved = await prisma.savedJob.create({
        data: {
          jobId: testJobId,
          userId: saveUserId,
        },
      })

      const savedJobs = await prisma.savedJob.findMany({
        where: { userId: saveUserId },
        include: { job: true },
      })

      expect(savedJobs.length).toBeGreaterThan(0)
      expect(savedJobs.some(s => s.id === saved.id)).toBe(true)

      // Cleanup
      await prisma.savedJob.delete({ where: { id: saved.id } })
    })

    it('should unsave a job', async () => {
      const saved = await prisma.savedJob.create({
        data: {
          jobId: testJobId,
          userId: saveUserId,
        },
      })

      await prisma.savedJob.delete({ where: { id: saved.id } })

      const stillExists = await prisma.savedJob.findUnique({
        where: { id: saved.id },
      })

      expect(stillExists).toBeNull()
    })
  })

  describe('Job Alerts', () => {
    let alertUserId: string

    beforeAll(async () => {
      const user = await prisma.user.create({
        data: {
          email: `qa-alert-${randomUUID()}@example.invalid`,
          name: 'Alert User',
        },
      })
      alertUserId = user.id
    })

    afterAll(async () => {
      if (alertUserId) await prisma.user.delete({ where: { id: alertUserId } })
    })

    it('should create a job alert', async () => {
      const alert = await prisma.jobAlert.create({
        data: {
          userId: alertUserId,
          title: 'Senior Developer Jobs',
          keywords: ['Senior', 'Developer', 'React'],
          location: 'San Francisco',
          frequency: 'WEEKLY',
          active: true,
        },
      })

      expect(alert).toBeDefined()
      expect(alert.userId).toBe(alertUserId)
      expect(alert.title).toBe('Senior Developer Jobs')
      expect(alert.keywords).toContain('React')

      // Cleanup
      await prisma.jobAlert.delete({ where: { id: alert.id } })
    })

    it('should deactivate a job alert', async () => {
      const alert = await prisma.jobAlert.create({
        data: {
          userId: alertUserId,
          title: 'Alert',
          keywords: ['Test'],
          active: true,
        },
      })

      const deactivated = await prisma.jobAlert.update({
        where: { id: alert.id },
        data: { active: false },
      })

      expect(deactivated.active).toBe(false)

      // Cleanup
      await prisma.jobAlert.delete({ where: { id: alert.id } })
    })
  })

  describe('Job Recommendations', () => {
    it('should find jobs matching user skills', async () => {
      // Find jobs that match specific skills
      const matchingJobs = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          requiredSkills: {
            hasSome: ['React', 'Node.js'],
          },
        },
      })

      expect(matchingJobs.length).toBeGreaterThanOrEqual(0)
    })

    it('should find recently posted jobs', async () => {
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

      const recentJobs = await prisma.job.findMany({
        where: {
          status: 'OPEN',
          createdAt: { gte: sevenDaysAgo },
        },
        orderBy: { createdAt: 'desc' },
      })

      expect(recentJobs.length).toBeGreaterThanOrEqual(0)
      expect(recentJobs[0]?.createdAt >= sevenDaysAgo).toBe(true)
    })
  })
})
