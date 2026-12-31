/** @jest-environment node */

import { NextRequest } from 'next/server'
import { POST as createSubscription } from '@/app/api/billing/create-subscription/route'
import { POST as stripeWebhook } from '@/app/api/billing/webhook/route'

jest.mock('@/lib/api-auth', () => ({
  auth: async () => ({ user: { id: 'qa-member', email: 'qa@example.invalid' } }),
}))
jest.mock('@/lib/db', () => ({ prisma: {} }))

it('loads the subscription route and returns 503 when billing is not configured', async () => {
  const original = process.env.STRIPE_SECRET_KEY
  delete process.env.STRIPE_SECRET_KEY
  try {
    const response = await createSubscription(new NextRequest('http://localhost/api/billing/create-subscription', { method: 'POST' }))
    expect(response.status).toBe(503)
  } finally {
    if (original === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = original
  }
})

it('loads the webhook route and rejects an unsigned request', async () => {
  const response = await stripeWebhook(new NextRequest('http://localhost/api/billing/webhook', { method: 'POST' }))
  expect(response.status).toBe(400)
})
