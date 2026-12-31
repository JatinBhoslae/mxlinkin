import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { createPaymentIntent } from '@/lib/stripe'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { amount, description, type } = await req.json()

    if (!amount || !description) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const paymentIntent = await createPaymentIntent(
      amount,
      session.user.id,
      description
    )

    // Track payment in database
    await prisma.payment.create({
      data: {
        userId: session.user.id,
        amount,
        currency: 'usd',
        status: 'PENDING',
        paymentMethod: 'STRIPE',
        stripePaymentId: paymentIntent.id,
        description,
        metadata: type ? { type } : undefined
      }
    })

    return NextResponse.json(
      {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Create payment intent error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
