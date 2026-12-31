import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import { compare, hash } from 'bcryptjs'
import { randomBytes } from 'crypto'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { passwordHash: true, email: true } })
  if (!user?.passwordHash || typeof body.password !== 'string' || !(await compare(body.password, user.passwordHash))) return NextResponse.json({ error: 'Current password is incorrect or unavailable' }, { status: 400 })
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return NextResponse.json({ error: 'Email is already in use' }, { status: 409 })
  const code = randomBytes(24).toString('hex')
  const identifier = `email-change:${session.user.id}:${email}`
  const hashed = await hash(code, 10)
  await prisma.verificationToken.deleteMany({ where: { identifier: { startsWith: `email-change:${session.user.id}:` } } })
  await prisma.verificationToken.create({ data: { identifier, token: hashed, expires: new Date(Date.now() + 10 * 60 * 1000) } })
  const sent = await sendEmail({ to: email, subject: 'Confirm your MXLinkin email change', text: `Your verification code is ${code}. It expires in 10 minutes.` })
  if (!sent) { await prisma.verificationToken.deleteMany({ where: { identifier } }); return NextResponse.json({ error: 'Could not send verification email' }, { status: 503 }) }
  return NextResponse.json({ success: true })
}

export async function PUT(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  if (typeof body.code !== 'string' || !/^[a-f0-9]{48}$/.test(body.code)) return NextResponse.json({ error: 'Invalid code' }, { status: 400 })
  const record = await prisma.verificationToken.findFirst({ where: { identifier: { startsWith: `email-change:${session.user.id}:` } } })
  if (!record || record.expires < new Date() || !(await compare(body.code, record.token))) return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
  const email = record.identifier.slice(`email-change:${session.user.id}:`.length)
  try {
    await prisma.$transaction(async tx => {
      const deleted = await tx.verificationToken.deleteMany({ where: { identifier: record.identifier, token: record.token } })
      if (deleted.count !== 1) throw new Error('Code already used')
      await tx.user.update({ where: { id: session.user!.id }, data: { email, emailVerified: new Date() } })
    })
    return NextResponse.json({ success: true, email })
  } catch { return NextResponse.json({ error: 'Email change failed. The email may already be in use.' }, { status: 409 }) }
}
