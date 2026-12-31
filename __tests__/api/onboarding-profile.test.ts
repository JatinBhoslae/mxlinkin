/** @jest-environment node */

import { randomUUID } from 'node:crypto'
import { PUT } from '@/app/api/profile/onboarding/route'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

jest.mock('@/lib/api-auth', () => ({ auth: jest.fn() }))
jest.setTimeout(30_000)

const email = `onboarding-${randomUUID()}@example.invalid`
const payload = {
  email, name: 'QA Member', headline: 'Engineer', location: 'Pune',
  skills: ['TypeScript', 'typescript'],
  experience: [{ title: 'Engineer', company: 'QA Company', startDate: '2025-01-01', endDate: '', current: true }],
}
const request = (body: object) => new Request('http://localhost/api/profile/onboarding', {
  method: 'PUT',
  body: JSON.stringify(body),
})

it('rejects signed-out requests', async () => {
  jest.mocked(auth).mockResolvedValue(null)
  expect((await PUT(request(payload))).status).toBe(401)
})

it('saves profile details and avoids duplicate skills and experience on retry', async () => {
  const user = await prisma.user.create({ data: { email } })
  try {
    jest.mocked(auth).mockResolvedValue({
      user: { id: user.id, email, name: null, image: null },
      expires: '2099-01-01T00:00:00.000Z',
    })
    expect((await PUT(request({ ...payload, email: 'different@example.invalid' }))).status).toBe(403)
    expect((await PUT(request(payload))).status).toBe(200)
    expect((await PUT(request(payload))).status).toBe(200)
    const profile = await prisma.profile.findUniqueOrThrow({
      where: { userId: user.id },
      include: { skills: true, experiences: true },
    })
    expect(profile).toMatchObject({ headline: 'Engineer', location: 'Pune' })
    expect(profile.skills).toHaveLength(1)
    expect(profile.experiences).toHaveLength(1)
  } finally {
    await prisma.user.delete({ where: { id: user.id } })
  }
})

afterAll(async () => prisma.$disconnect())
