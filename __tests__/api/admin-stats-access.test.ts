/** @jest-environment node */

import { NextRequest } from 'next/server'
import { GET } from '@/app/api/admin/stats/route'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

jest.mock('@/lib/api-auth', () => ({ auth: jest.fn() }))
jest.mock('@/lib/db', () => ({ prisma: { report: { count: jest.fn() } } }))

describe('admin stats authorization', () => {
  beforeEach(() => jest.clearAllMocks())

  it('requires authentication', async () => {
    jest.mocked(auth).mockResolvedValue(null)
    const result = await GET(new NextRequest('http://localhost/api/admin/stats'))
    expect(result.status).toBe(401)
    expect(prisma.report.count).not.toHaveBeenCalled()
  })

  it('requires the database-backed admin role', async () => {
    jest.mocked(auth).mockResolvedValue({
      user: { id: 'fixture-member', email: 'member@example.invalid', isAdmin: false, name: null, image: null },
      expires: '2099-01-01T00:00:00.000Z',
    })
    const result = await GET(new NextRequest('http://localhost/api/admin/stats'))
    expect(result.status).toBe(403)
    expect(prisma.report.count).not.toHaveBeenCalled()
  })
})
