/** @jest-environment node */

import { NextRequest } from 'next/server'
import { POST } from '@/app/api/videos/[videoId]/process/route'
import { auth } from '@/lib/api-auth'
import { isVideoProcessingEnabled } from '@/lib/feature-flags'
import { prisma } from '@/lib/db'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/feature-flags', () => ({
  isVideoProcessingEnabled: jest.fn(),
}))

jest.mock('@/lib/db', () => ({
  prisma: {
    video: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}))

jest.mock('fs/promises', () => ({
  readFile: jest.fn(),
}))

jest.mock('fs', () => ({
  existsSync: jest.fn(),
}))

jest.mock('@/lib/cdn-streaming', () => ({
  CloudinaryIntegration: jest.fn().mockImplementation(() => ({
    uploadVideo: jest.fn().mockResolvedValue({
      publicId: 'mxlinkin/videos/00000000-0000-4000-8000-000000000123',
      secureUrl: 'https://res.cloudinary.com/demo/video/upload/mxlinkin/videos/00000000-0000-4000-8000-000000000123.mp4',
      thumbnailUrl: 'https://res.cloudinary.com/demo/video/upload/so_0/mxlinkin/videos/00000000-0000-4000-8000-000000000123.jpg',
      bytes: 1234,
      duration: 12,
      version: 1,
    }),
  })),
  isCloudinaryConfigured: jest.fn(() => true),
}))

const authMock = auth as jest.MockedFunction<typeof auth>
const isVideoProcessingEnabledMock = isVideoProcessingEnabled as jest.MockedFunction<typeof isVideoProcessingEnabled>
const findVideoMock = jest.mocked(prisma.video.findUnique)
const updateVideoMock = jest.mocked(prisma.video.update)
const readFileMock = readFile as jest.MockedFunction<typeof readFile>
const existsSyncMock = existsSync as jest.MockedFunction<typeof existsSync>

describe('POST /api/videos/[videoId]/process', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'user-1', email: 'qa@example.invalid', name: null, image: null }, expires: '2099-01-01T00:00:00.000Z' })
    isVideoProcessingEnabledMock.mockReturnValue(true)
    findVideoMock.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000123',
      userId: 'user-1',
      videoUrl: '/api/videos/serve/00000000-0000-4000-8000-000000000123.mp4',
    } as never)
    updateVideoMock.mockResolvedValue({} as never)
    existsSyncMock.mockReturnValue(true)
    readFileMock.mockResolvedValue(Buffer.from('video-data'))
    process.env.CLOUDINARY_CLOUD_NAME = 'demo'
    process.env.CLOUDINARY_API_KEY = 'key'
    process.env.CLOUDINARY_API_SECRET = 'secret'
  })

  it('uploads a local raw file to Cloudinary and marks the video ready', async () => {
    const req = new NextRequest('http://localhost/api/videos/00000000-0000-4000-8000-000000000123/process', { method: 'POST' })

    const res = await POST(req, { params: Promise.resolve({ videoId: '00000000-0000-4000-8000-000000000123' }) })
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('ready')
    expect(data.provider).toBe('cloudinary')
    expect(updateVideoMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { id: '00000000-0000-4000-8000-000000000123' },
        data: expect.objectContaining({
          status: 'ready',
          videoUrl: expect.stringContaining('res.cloudinary.com'),
          thumbnailUrl: expect.stringContaining('.jpg'),
        }),
      })
    )
  })
})