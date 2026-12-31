/** @jest-environment node */

import { NextRequest } from 'next/server'
import { GET as getLeadSearch } from '@/app/api/sales/leads/search/route'
import { GET as getSavedSearches } from '@/app/api/sales/searches/route'
import { POST as shareSavedSearch } from '@/app/api/sales/searches/[searchId]/share/route'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/db', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    salesSearch: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    teamMember: {
      findFirst: jest.fn(),
    },
  },
}))

describe('Sales route regression guards', () => {
  const authMock = auth as jest.Mock
  const prismaMock = prisma as any

  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'user-1' } })
  })

  it('sanitizes invalid pagination params for saved searches', async () => {
    prismaMock.salesSearch.findMany.mockResolvedValue([])
    prismaMock.salesSearch.count.mockResolvedValue(0)

    const req = new NextRequest('http://localhost/api/sales/searches?limit=abc&offset=xyz')
    const res = await getSavedSearches(req)

    expect(res.status).toBe(200)
    expect(prismaMock.salesSearch.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 20,
        skip: 0,
      })
    )
  })

  it('uses isCurrent experience filter when searching by company', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      premiumTier: 'SALES_NAVIGATOR',
      premiumExpiresAt: new Date(Date.now() + 60_000).toISOString(),
    })
    prismaMock.user.findMany.mockResolvedValue([])

    const req = new NextRequest('http://localhost/api/sales/leads/search?company=Acme')
    const res = await getLeadSearch(req)

    expect(res.status).toBe(200)

    const queryArg = prismaMock.user.findMany.mock.calls[0][0]
    expect(queryArg.where.profile.experiences.some.isCurrent).toBe(true)
  })

  it('rejects share when caller is not in the target team', async () => {
    prismaMock.salesSearch.findUnique.mockResolvedValue({
      id: 'search-1',
      userId: 'user-1',
      name: 'My Search',
      filters: {},
    })
    prismaMock.teamMember.findFirst.mockResolvedValue(null)

    const req = new NextRequest('http://localhost/api/sales/searches/search-1/share', {
      method: 'POST',
      body: JSON.stringify({ teamId: 'team-1' }),
    })

    const res = await shareSavedSearch(req, {
      params: Promise.resolve({ searchId: 'search-1' }),
    })

    expect(res.status).toBe(403)
  })
})
