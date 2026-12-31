/** @jest-environment node */

import { GET } from '@/app/api/calls/ice-config/route'
import { auth } from '@/lib/api-auth'
import { getFeatureFlags, isWebrtcTurnEnabled } from '@/lib/feature-flags'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/feature-flags', () => ({
  getFeatureFlags: jest.fn(),
  isWebrtcTurnEnabled: jest.fn(),
}))

const authMock = auth as jest.MockedFunction<typeof auth>
const getFeatureFlagsMock = getFeatureFlags as jest.MockedFunction<typeof getFeatureFlags>
const isWebrtcTurnEnabledMock = isWebrtcTurnEnabled as jest.MockedFunction<typeof isWebrtcTurnEnabled>

describe('GET /api/calls/ice-config', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env = { ...originalEnv }
    authMock.mockResolvedValue({ user: { id: 'user-1', email: 'qa@example.invalid', name: null, image: null }, expires: '2099-01-01T00:00:00.000Z' })
    getFeatureFlagsMock.mockReturnValue({
      webrtcTurn: {
        enabled: false,
        stunServers: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'],
        description: 'TURN relay',
      },
    } as ReturnType<typeof getFeatureFlags>)
    isWebrtcTurnEnabledMock.mockReturnValue(false)
    delete process.env.TURN_SERVER_URL
    delete process.env.TURN_USERNAME
    delete process.env.TURN_CREDENTIAL
  })

  afterAll(() => {
    process.env = originalEnv
  })

  it('returns 401 when unauthenticated', async () => {
    authMock.mockResolvedValue(null)

    const res = await GET()
    const data = await res.json()

    expect(res.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })

  it('returns STUN-only config when TURN is disabled', async () => {
    const res = await GET()
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.turnEnabled).toBe(false)
    expect(data.iceServers).toEqual([
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ])
    expect(res.headers.get('Cache-Control')).toBe('no-cache, no-store, must-revalidate')
  })

  it('includes TURN when enabled and credentials are configured', async () => {
    isWebrtcTurnEnabledMock.mockReturnValue(true)
    process.env.TURN_SERVER_URL = 'turn:relay.example.com:3478'
    process.env.TURN_USERNAME = 'turn-user'
    process.env.TURN_CREDENTIAL = 'turn-pass'

    const res = await GET()
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.turnEnabled).toBe(true)
    expect(data.iceServers).toContainEqual({
      urls: 'turn:relay.example.com:3478',
      username: 'turn-user',
      credential: 'turn-pass',
    })
  })
})