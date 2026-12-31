/** @jest-environment node */

import { NextRequest } from 'next/server'
import { GET } from '@/app/api/recordings/route'
import { prisma } from '@/lib/prisma'

jest.mock('@/lib/api-auth', () => ({ auth: async () => ({ user: { id: 'fixture-owner' } }) }))
jest.mock('@/lib/prisma', () => ({ prisma: { recording: { findMany: jest.fn() } } }))

describe('recording filters', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['streamId=bad-id', 'streamId'],
    ['streamType=unsupported', 'streamType'],
  ])('rejects %s before querying the database', async (query, field) => {
    const response = await GET(new NextRequest(`http://localhost/api/recordings?${query}`))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid recording filter', field })
    expect(prisma.recording.findMany).not.toHaveBeenCalled()
  })

  it('keeps the broadcast ownership filter when given a valid stream ID', async () => {
    const id = '00000000-0000-4000-8000-000000000123'
    jest.mocked(prisma.recording.findMany).mockResolvedValue([])
    const response = await GET(new NextRequest(`http://localhost/api/recordings?streamId=${id}&streamType=broadcast`))
    expect(response.status).toBe(200)
    expect(prisma.recording.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        streamId: id,
        streamType: 'broadcast',
        OR: [{ streamType: { not: 'broadcast' } }, { uploadedBy: 'fixture-owner' }],
      },
    }))
  })
})
