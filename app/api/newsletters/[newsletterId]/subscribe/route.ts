import { auth } from '@/lib/api-auth';
import { 
  addNewsletterSubscription, 
  removeNewsletterSubscription,
  getNewsletterSubscriberCount,
  getNewsletterSubscriptions 
} from '@/lib/newsletter-subs';
import { NextResponse } from 'next/server';

export async function GET(
  _: Request,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  const { newsletterId } = await params;
  const subscribers = getNewsletterSubscriberCount(newsletterId);
  const isSubscribed = session?.user?.id
    ? getNewsletterSubscriptions(session.user.id).includes(newsletterId)
    : false;

  return NextResponse.json({
    newsletterId,
    subscribers,
    isSubscribed,
  });
}

export async function POST(
  _: Request,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { newsletterId } = await params;
  await addNewsletterSubscription(session.user.id, newsletterId);
  const subscribers = getNewsletterSubscriberCount(newsletterId);

  return NextResponse.json({ 
    success: true, 
    newsletterId, 
    subscribers, 
    isSubscribed: true 
  });
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ newsletterId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { newsletterId } = await params;
  await removeNewsletterSubscription(session.user.id, newsletterId);
  const subscribers = getNewsletterSubscriberCount(newsletterId);

  return NextResponse.json({ 
    success: true, 
    newsletterId, 
    subscribers, 
    isSubscribed: false 
  });
}
