/** @jest-environment node */

import { NextRequest } from 'next/server'
import { POST } from '@/app/api/videos/upload/route'
import { auth } from '@/lib/api-auth'
import { getFeatureFlags, isVideoProcessingEnabled } from '@/lib/feature-flags'
import { prisma } from '@/lib/db'
import { mkdir, writeFile } from 'fs/promises'
import { randomUUID } from 'crypto'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/feature-flags', () => ({
  getFeatureFlags: jest.fn(),
  isVideoProcessingEnabled: jest.fn(),
}))

jest.mock('@/lib/db', () => ({
  prisma: {
    video: {
      create: jest.fn(),
    },
  },
}))

jest.mock('fs/promises', () => ({
  mkdir: jest.fn(),
  writeFile: jest.fn(),
}))

jest.mock('crypto', () => ({
  randomUUID: jest.fn(),
}))

const authMock = auth as jest.MockedFunction<typeof auth>
const getFeatureFlagsMock = getFeatureFlags as jest.MockedFunction<typeof getFeatureFlags>
const isVideoProcessingEnabledMock = isVideoProcessingEnabled as jest.MockedFunction<typeof isVideoProcessingEnabled>
const createVideoMock = jest.mocked(prisma.video.create)
const mkdirMock = mkdir as jest.MockedFunction<typeof mkdir>
const writeFileMock = writeFile as jest.MockedFunction<typeof writeFile>
const randomUUIDMock = randomUUID as jest.MockedFunction<typeof randomUUID>

function buildVideoRequest(file?: File) {
  const formData = new FormData()
  if (file) {
    formData.append('video', file)
  }
  formData.append('context', 'post')

  return new NextRequest('http://localhost/api/videos/upload', {
    method: 'POST',
    body: formData,
  })
}

describe('POST /api/videos/upload', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'user-1', email: 'qa@example.invalid', name: null, image: null }, expires: '2099-01-01T00:00:00.000Z' })
    isVideoProcessingEnabledMock.mockReturnValue(true)
    getFeatureFlagsMock.mockReturnValue({
      videoProcessing: {
        enabled: true,
        maxFileSizeMB: 500,
        acceptedFormats: ['video/mp4', 'video/webm', 'video/quicktime'],
        description: 'Video pipeline',
      },
    } as ReturnType<typeof getFeatureFlags>)
    randomUUIDMock.mockReturnValue('00000000-0000-4000-8000-000000000123')
    createVideoMock.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000123',
      status: 'pending',
    } as never)
    mkdirMock.mockResolvedValue(undefined)
    writeFileMock.mockResolvedValue(undefined)
  })

  it('returns 401 when unauthenticated', async () => {
    authMock.mockResolvedValue(null)

    const res = await POST(buildVideoRequest())
    const data = await res.json()

    expect(res.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })

  it('returns 503 when video processing is disabled', async () => {
    isVideoProcessingEnabledMock.mockReturnValue(false)

    const res = await POST(buildVideoRequest())
    const data = await res.json()

    expect(res.status).toBe(503)
    expect(data.enabled).toBe(false)
  })

  it('returns 400 when no file is provided', async () => {
    const res = await POST(buildVideoRequest())
    const data = await res.json()

    expect(res.status).toBe(400)
    expect(data.error).toBe('No video file provided')
  })

  it('returns 400 for unsupported formats', async () => {
    const file = new File(['bad'], 'clip.avi', { type: 'video/x-msvideo' })

    const res = await POST(buildVideoRequest(file))
    const data = await res.json()

    expect(res.status).toBe(400)
    expect(data.error).toContain('Unsupported format')
  })

  it('stores the file and creates a pending record for supported videos', async () => {
    const file = new File(['video-data'], 'clip.mp4', { type: 'video/mp4' })

    const res = await POST(buildVideoRequest(file))
    const data = await res.json()

    expect(res.status).toBe(201)
    expect(data.id).toBe('00000000-0000-4000-8000-000000000123')
    expect(data.status).toBe('pending')
    expect(mkdirMock).toHaveBeenCalled()
    expect(writeFileMock).toHaveBeenCalled()
    expect(createVideoMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          id: '00000000-0000-4000-8000-000000000123',
          userId: 'user-1',
          status: 'pending',
          videoUrl: '/api/videos/serve/00000000-0000-4000-8000-000000000123.mp4',
        }),
      })
    )
  })
})