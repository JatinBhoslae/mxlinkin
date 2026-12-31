/** @jest-environment node */

import { NextRequest } from 'next/server'
import { GET } from '@/app/api/sales/leads/route'
import { prisma } from '@/lib/db'

jest.mock('@/lib/api-auth', () => ({ auth: async () => null }))
jest.mock('@/lib/db', () => ({ prisma: { lead: { findMany: jest.fn() } } }))

it('requires a session before listing saved leads', async () => {
  const response = await GET(new NextRequest('http://localhost/api/sales/leads'))
  expect(response.status).toBe(401)
  expect(prisma.lead.findMany).not.toHaveBeenCalled()
})
