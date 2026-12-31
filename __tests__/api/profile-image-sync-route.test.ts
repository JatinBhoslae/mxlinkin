/** @jest-environment node */

import { NextRequest } from 'next/server'
import { PUT } from '@/app/api/profile/route'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/db', () => ({
  prisma: {
    $transaction: jest.fn(),
    profile: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
  },
}))

const authMock = auth as jest.Mock
const prismaMock = prisma as jest.Mocked<typeof prisma>

describe('PUT /api/profile avatar synchronization', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'user-1' } })
    ;(prismaMock.profile.findUnique as jest.Mock).mockResolvedValue({
      userId: 'user-1',
      photoUrl: '/uploads/old-avatar.jpg',
    })
    ;(prismaMock.profile.update as jest.Mock).mockResolvedValue({
      userId: 'user-1',
      photoUrl: '/uploads/new-avatar.jpg',
    })
    ;(prismaMock.user.update as jest.Mock).mockResolvedValue({})
    ;(prismaMock.$transaction as jest.Mock).mockImplementation(
      (callback: (transaction: typeof prismaMock) => Promise<unknown>) => callback(prismaMock)
    )
  })

  it('updates both the profile photo and shared user image', async () => {
    const request = new NextRequest('http://localhost/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ photoUrl: '/uploads/new-avatar.jpg' }),
    })

    const response = await PUT(request)

    expect(response.status).toBe(200)
    expect(prismaMock.profile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ photoUrl: '/uploads/new-avatar.jpg' }),
      })
    )
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { image: '/uploads/new-avatar.jpg' },
    })
  })
})
