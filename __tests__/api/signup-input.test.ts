/** @jest-environment node */

import { NextRequest } from 'next/server'
import { POST } from '@/app/api/auth/signup/route'
import { prisma } from '@/lib/db'
import { sendVerificationEmail } from '@/lib/email'

jest.mock('@/lib/db', () => ({ prisma: { user: { findUnique: jest.fn() } } }))
jest.mock('@/lib/email', () => ({ sendVerificationEmail: jest.fn() }))

it.each([
  { email: 'invalid-address', name: 'Test User', password: 'test-password' },
  { email: 'fixture@example.invalid', name: '', password: 'test-password' },
  { email: 'fixture@example.invalid', name: 'Test User', password: 'short' },
  { email: 'fixture@example.invalid', name: 'Test User', password: 'x'.repeat(73) },
])('rejects invalid registration before persistence or sending email', async input => {
  const response = await POST(new NextRequest('http://localhost/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  }))
  expect(response.status).toBe(400)
  expect(prisma.user.findUnique).not.toHaveBeenCalled()
  expect(sendVerificationEmail).not.toHaveBeenCalled()
})
