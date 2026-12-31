import { NextRequest, NextResponse } from 'next/server'
import { hash } from 'bcryptjs'
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/jwt'
import { sendVerificationEmail } from '@/lib/email'
import { Prisma } from '@prisma/client'
import { z } from 'zod'

const signupInput = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).refine(value => Buffer.byteLength(value, 'utf8') <= 72),
  name: z.string().trim().min(1).max(100),
})

export async function POST(req: NextRequest) {
  try {
    const parsed = signupInput.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Enter a valid email, name and password of at least 8 characters and at most 72 UTF-8 bytes' },
        { status: 400 }
      )
    }
    const { email: normalizedEmail, password, name } = parsed.data

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await hash(password, 10)

    const verificationIdentifier = `email-verify:${normalizedEmail}`
    const verificationToken = randomBytes(32).toString('hex')
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const user = await prisma.$transaction(async tx => {
      const created = await tx.user.create({
        data: { email: normalizedEmail, passwordHash: hashedPassword, name, profile: { create: {} } },
        select: { id: true, email: true, name: true },
      })
      await tx.verificationToken.deleteMany({ where: { identifier: verificationIdentifier } })
      await tx.verificationToken.create({
        data: { identifier: verificationIdentifier, token: verificationToken, expires: verificationExpires },
      })
      return created
    })

    const verificationEmailSent = await sendVerificationEmail(normalizedEmail, verificationToken)

    // Generate token
    const token = generateToken(user.id, user.email)

    return NextResponse.json(
      {
        message: 'User created successfully',
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        },
        verificationEmailSent,
        token
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 })
    }
    console.error('Signup error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
    )
  }
}
