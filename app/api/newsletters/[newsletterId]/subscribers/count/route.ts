import { getNewsletterSubscriberCount } from '@/lib/newsletter-subs'
import { NextResponse } from 'next/server'

export async function GET(
  _: Request,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const { newsletterId } = await params
  const count = getNewsletterSubscriberCount(newsletterId)
  return NextResponse.json({ count, subscribers: count })
}
