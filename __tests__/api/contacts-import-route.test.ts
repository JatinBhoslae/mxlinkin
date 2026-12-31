/** @jest-environment node */

import { GET } from '@/app/api/contacts/import/route'
import { auth } from '@/lib/api-auth'
import { getFeatureFlags, isContactsImportEnabled } from '@/lib/feature-flags'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/feature-flags', () => ({
  getFeatureFlags: jest.fn(),
  isContactsImportEnabled: jest.fn(),
}))

const authMock = auth as jest.MockedFunction<typeof auth>
const getFeatureFlagsMock = getFeatureFlags as jest.MockedFunction<typeof getFeatureFlags>
const isContactsImportEnabledMock = isContactsImportEnabled as jest.MockedFunction<typeof isContactsImportEnabled>

describe('GET /api/contacts/import', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'user-1', email: 'qa@example.invalid', name: null, image: null }, expires: '2099-01-01T00:00:00.000Z' })
    getFeatureFlagsMock.mockReturnValue({
      contactsImport: {
        enabled: true,
        supportedProviders: ['csv', 'google', 'outlook'],
        description: 'Import contacts',
      },
    } as ReturnType<typeof getFeatureFlags>)
    isContactsImportEnabledMock.mockReturnValue(true)
  })

  it('returns 401 when unauthenticated', async () => {
    authMock.mockResolvedValue(null)

    const res = await GET()
    const data = await res.json()

    expect(res.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })

  it('returns enabled contacts import metadata when feature is on', async () => {
    const res = await GET()
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.enabled).toBe(true)
    expect(data.supportedProviders).toEqual(['csv', 'google', 'outlook'])
    expect(data.message).toContain('available')
  })

  it('hides providers when the feature is disabled', async () => {
    isContactsImportEnabledMock.mockReturnValue(false)

    const res = await GET()
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.enabled).toBe(false)
    expect(data.supportedProviders).toEqual([])
    expect(data.message).toContain('disabled')
  })
})