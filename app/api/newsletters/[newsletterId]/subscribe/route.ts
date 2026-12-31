import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
// QA: distinguish new database newsletters from legacy article subscription identifiers.
const isUuid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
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
  if(isUuid(newsletterId)&&await prisma.qaNewsletter.findUnique({where:{id:newsletterId},select:{id:true}})){const subscribers=await prisma.qaNewsletterSubscription.count({where:{newsletterId}});const isSubscribed=session?.user?.id?Boolean(await prisma.qaNewsletterSubscription.findUnique({where:{newsletterId_userId:{newsletterId,userId:session.user.id}}})):false;return NextResponse.json({newsletterId,subscribers,isSubscribed})}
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
  if(isUuid(newsletterId)&&await prisma.qaNewsletter.findUnique({where:{id:newsletterId},select:{id:true}})){await prisma.qaNewsletterSubscription.upsert({where:{newsletterId_userId:{newsletterId,userId:session.user.id}},create:{newsletterId,userId:session.user.id},update:{}});return NextResponse.json({success:true,newsletterId,subscribers:await prisma.qaNewsletterSubscription.count({where:{newsletterId}}),isSubscribed:true})}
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
  if(isUuid(newsletterId)&&await prisma.qaNewsletter.findUnique({where:{id:newsletterId},select:{id:true}})){await prisma.qaNewsletterSubscription.deleteMany({where:{newsletterId,userId:session.user.id}});return NextResponse.json({success:true,newsletterId,subscribers:await prisma.qaNewsletterSubscription.count({where:{newsletterId}}),isSubscribed:false})}
  await removeNewsletterSubscription(session.user.id, newsletterId);
  const subscribers = getNewsletterSubscriberCount(newsletterId);

  return NextResponse.json({ 
    success: true, 
    newsletterId, 
    subscribers, 
    isSubscribed: false 
  });
}
