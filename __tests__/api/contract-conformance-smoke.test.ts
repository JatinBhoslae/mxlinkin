/** @jest-environment node */

import { NextRequest } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

import { GET as getBillingSubscription } from '@/app/api/billing/subscription/route'
import { GET as getBillingInvoices } from '@/app/api/billing/invoices/route'
import { POST as postChangePlan } from '@/app/api/billing/subscription/change-plan/route'
import { GET as getOAuthAccounts } from '@/app/api/oauth/accounts/route'
import { POST as postOAuthConnect } from '@/app/api/oauth/connect/route'
import { GET as getIntegrations } from '@/app/api/integrations/route'
import { GET as getSkillEndorsements } from '@/app/api/skills/[skillId]/endorsements/route'
import { GET as getCallStatus } from '@/app/api/calls/[callId]/status/route'
import { POST as publishArticle } from '@/app/api/articles/[articleId]/publish/route'
import { GET as getCommunities } from '@/app/api/communities/route'
import { DELETE as leaveCommunity } from '@/app/api/communities/[communityId]/join/route'

jest.mock('@/lib/api-auth', () => ({
  auth: jest.fn(),
}))

jest.mock('@/lib/db', () => ({
  prisma: {
    subscription: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    payment: {
      findMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    oAuthConnection: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    calendarSync: {
      findMany: jest.fn(),
    },
    skillEndorsement: {
      findMany: jest.fn(),
    },
    videoCall: {
      findFirst: jest.fn(),
    },
    article: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    group: {
      findMany: jest.fn(),
    },
    groupMember: {
      deleteMany: jest.fn(),
    },
  },
}))

describe('API contract conformance smoke', () => {
  const authMock = auth as jest.Mock
  const prismaMock = prisma as any

  beforeEach(() => {
    jest.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: 'user-1' } })
  })

  it('returns billing subscription in Flutter-compatible shape', async () => {
    prismaMock.subscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      tier: 'PREMIUM',
      status: 'ACTIVE',
      currentPeriodStart: new Date('2026-01-01T00:00:00.000Z'),
      currentPeriodEnd: new Date('2026-02-01T00:00:00.000Z'),
      cancelAtPeriodEnd: false,
      canceledAt: null,
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    })

    const res = await getBillingSubscription()
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data).toMatchObject({
      id: 'sub-1',
      planName: 'Premium',
      monthlyPrice: 39,
      currency: 'USD',
      isActive: true,
      billingCycle: 'monthly',
    })
    expect(typeof data.nextBillingDate).toBe('string')
  })

  it('maps billing invoices to required invoice contract fields', async () => {
    prismaMock.payment.findMany.mockResolvedValue([
      {
        id: 'pay-1',
        amount: 199,
        currency: 'USD',
        status: 'COMPLETED',
        paymentMethod: 'STRIPE',
        description: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T01:00:00.000Z'),
        metadata: null,
      },
    ])

    const res = await getBillingInvoices()
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(Array.isArray(data)).toBe(true)
    expect(data[0]).toMatchObject({
      id: 'pay-1',
      invoiceNumber: expect.stringMatching(/^INV-/),
      amount: 199,
      currency: 'USD',
      status: 'paid',
    })
    expect(data[0].issuedAt).toBeDefined()
    expect(data[0].paidAt).toBeDefined()
  })

  it('accepts planName alias in change-plan route', async () => {
    prismaMock.subscription.upsert.mockResolvedValue({ id: 'sub-1' })
    prismaMock.user.update.mockResolvedValue({ id: 'user-1' })

    const req = new NextRequest('http://localhost/api/billing/subscription/change-plan', {
      method: 'POST',
      body: JSON.stringify({ planName: 'Sales Navigator' }),
    })

    const res = await postChangePlan(req)
    expect(res.status).toBe(200)
    expect(prismaMock.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ tier: 'SALES_NAVIGATOR' }),
        create: expect.objectContaining({ tier: 'SALES_NAVIGATOR' }),
      }),
    )
  })

  it('returns oauth accounts and integrations in Flutter-compatible list shapes', async () => {
    prismaMock.oAuthConnection.findMany.mockResolvedValue([
      {
        id: 'oauth-1',
        provider: 'google',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ])
    prismaMock.user.findUnique.mockResolvedValue({ email: 'user@test.com', name: 'User' })
    prismaMock.calendarSync.findMany.mockResolvedValue([
      {
        id: 'cal-1',
        provider: 'google',
        eventId: 'ev-1',
        externalEventId: 'ext-1',
        syncedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ])

    const accountsRes = await getOAuthAccounts()
    const accounts = await accountsRes.json()
    expect(accountsRes.status).toBe(200)
    expect(accounts[0]).toMatchObject({
      id: 'oauth-1',
      provider: 'google',
      email: 'user@test.com',
      displayName: 'User',
    })

    const integrationsRes = await getIntegrations()
    const integrations = await integrationsRes.json()
    expect(integrationsRes.status).toBe(200)
    expect(Array.isArray(integrations)).toBe(true)
    expect(integrations[0]).toMatchObject({
      id: expect.any(String),
      name: expect.any(String),
      isConnected: true,
    })
  })

  it('allows oauth connect with provider-only payload', async () => {
    prismaMock.oAuthConnection.upsert.mockResolvedValue({ id: 'oauth-1' })

    const req = new NextRequest('http://localhost/api/oauth/connect', {
      method: 'POST',
      body: JSON.stringify({ provider: 'google' }),
    })

    const res = await postOAuthConnect(req)
    expect(res.status).toBe(200)
    expect(prismaMock.oAuthConnection.upsert).toHaveBeenCalled()
    const callArg = prismaMock.oAuthConnection.upsert.mock.calls[0][0]
    expect(callArg.create.accessToken).toEqual(expect.any(String))
    expect(callArg.create.accessToken.length).toBeGreaterThan(0)
  })

  it('maps skill endorsements and call status to expected enum-safe values', async () => {
    prismaMock.skillEndorsement.findMany.mockResolvedValue([
      {
        id: 'endorse-1',
        skillId: 'skill-1',
        endorserId: 'user-2',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        endorser: { id: 'user-2', name: 'Endorser' },
        skill: { profile: { userId: 'user-3' } },
      },
    ])
    prismaMock.videoCall.findFirst.mockResolvedValue({ status: 'SCHEDULED' })

    const endorsementsRes = await getSkillEndorsements(new Request('http://localhost'), {
      params: Promise.resolve({ skillId: 'skill-1' }),
    })
    const endorsements = await endorsementsRes.json()
    expect(endorsementsRes.status).toBe(200)
    expect(endorsements[0]).toMatchObject({
      skillId: 'skill-1',
      endorsedUserId: 'user-3',
      endorsedByUserId: 'user-2',
      endorsedByName: 'Endorser',
    })

    const callStatusRes = await getCallStatus(new Request('http://localhost'), {
      params: Promise.resolve({ callId: 'call-1' }),
    })
    const callStatusData = await callStatusRes.json()
    expect(callStatusRes.status).toBe(200)
    expect(callStatusData.status).toBe('incoming')
  })

  it('returns raw article object from publish and supports community leave/list shape', async () => {
    prismaMock.article.findUnique.mockResolvedValue({ id: 'article-1', authorId: 'user-1', publishedAt: null })
    prismaMock.article.update.mockResolvedValue({ id: 'article-1', isDraft: false })
    prismaMock.group.findMany.mockResolvedValue([
      {
        id: 'community-1',
        name: 'Community',
        description: null,
        _count: { members: 5 },
        members: [{ id: 'member-1' }],
      },
    ])
    prismaMock.groupMember.deleteMany.mockResolvedValue({ count: 1 })

    const publishRes = await publishArticle(new Request('http://localhost'), {
      params: Promise.resolve({ articleId: 'article-1' }),
    })
    const publishData = await publishRes.json()
    expect(publishRes.status).toBe(200)
    expect(publishData).toMatchObject({ id: 'article-1', isDraft: false })
    expect(publishData.success).toBeUndefined()

    const communitiesRes = await getCommunities()
    const communitiesData = await communitiesRes.json()
    expect(communitiesRes.status).toBe(200)
    expect(communitiesData[0]).toMatchObject({
      id: 'community-1',
      membersCount: 5,
      isMember: true,
      category: 'General',
    })

    const leaveRes = await leaveCommunity(new Request('http://localhost', { method: 'DELETE' }), {
      params: Promise.resolve({ communityId: 'community-1' }),
    })
    expect(leaveRes.status).toBe(200)
    expect(prismaMock.groupMember.deleteMany).toHaveBeenCalledWith({
      where: { groupId: 'community-1', userId: 'user-1' },
    })
  })
})
