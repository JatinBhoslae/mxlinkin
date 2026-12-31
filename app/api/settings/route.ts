// QA remediation: settings persistence and privacy limitations.
import { validPhone } from '@/lib/qa-validation'
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function buildSettings(user: any, preferences: any) {
  return {
    email: user.email,
    phone: user.phoneNumber,
    language: 'en',
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    profileVisibility: 'anyone',
    showLastActive: true,
    showProfilePhotoBrowsing: true,
    messagingPermissions: 'connections',
    allowConnectionRequests: true,
    showProfileInSearchEngines: true,
    emailNotifications: !preferences?.unsubscribeFromAll,
    pushNotifications: preferences?.pushEnabled ?? true,
    notifyMessages: preferences?.inAppNewMessages ?? true,
    notifyConnectionRequests: preferences?.inAppConnectionRequests ?? true,
    notifyPostLikes: preferences?.inAppPostReactions ?? true,
    notifyComments: preferences?.inAppPostComments ?? true,
    notifyMentions: true,
    notifyJobAlerts: preferences?.inAppJobAlerts ?? true,
    notifyNewsletters: preferences?.emailWeeklyDigest ?? true,
    darkMode: false,
    themeMode: 'system',
    allowDataSharing: true,
    personalizedAds: true,
  };
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [user, preferences] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        phoneNumber: true,
        twoFactorEnabled: true,
      },
    }),
    prisma.notificationPreference.findUnique({ where: { userId: session.user.id } }),
  ]);

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const accountPrefs = await prisma.$queryRaw<Array<{ language: string; timezone: string; emailFrequency: string }>>`SELECT "language", "timezone", "emailFrequency" FROM "AccountPreferences" WHERE "userId" = ${session.user.id}::uuid`;
  return NextResponse.json({ ...buildSettings(user, preferences), ...(accountPrefs[0] || { language: 'en', timezone: 'Asia/Kolkata', emailFrequency: 'weekly' }) });
}

// QA remediation (PUT): settings persistence and privacy limitations.
export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));

  if (!validPhone(body.phone)) return NextResponse.json({ error: 'Enter a valid phone number.' }, { status: 400 });
  if (body.accountPreferences) {
    const { language, timezone, emailFrequency } = body.accountPreferences;
    if (!['en','es','fr','de','zh','ja'].includes(language) || !['America/Los_Angeles','America/Denver','America/Chicago','America/New_York','Europe/London','Europe/Paris','Asia/Tokyo','Asia/Shanghai','Asia/Kolkata'].includes(timezone) || !['realtime','daily','weekly','never'].includes(emailFrequency)) return NextResponse.json({ error: 'Invalid preferences' }, { status: 400 });
    await prisma.$executeRaw`INSERT INTO "AccountPreferences" ("userId", "language", "timezone", "emailFrequency") VALUES (${session.user.id}::uuid, ${language}, ${timezone}, ${emailFrequency}) ON CONFLICT ("userId") DO UPDATE SET "language" = EXCLUDED."language", "timezone" = EXCLUDED."timezone", "emailFrequency" = EXCLUDED."emailFrequency"`;
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(typeof body?.email === 'string' ? { email: body.email } : {}),
      ...(typeof body?.phone === 'string' || body?.phone === null ? { phoneNumber: body.phone || null, phoneVerified: false } : {}),
    },
  });

  await prisma.notificationPreference.upsert({
    where: { userId: session.user.id },
    create: {
      userId: session.user.id,
      pushEnabled: body?.pushNotifications ?? true,
      inAppNewMessages: body?.notifyMessages ?? true,
      inAppConnectionRequests: body?.notifyConnectionRequests ?? true,
      inAppPostReactions: body?.notifyPostLikes ?? true,
      inAppPostComments: body?.notifyComments ?? true,
      inAppJobAlerts: body?.notifyJobAlerts ?? true,
      emailWeeklyDigest: body?.notifyNewsletters ?? true,
      unsubscribeFromAll: body?.emailNotifications === false,
    },
    update: {
      pushEnabled: body?.pushNotifications ?? undefined,
      inAppNewMessages: body?.notifyMessages ?? undefined,
      inAppConnectionRequests: body?.notifyConnectionRequests ?? undefined,
      inAppPostReactions: body?.notifyPostLikes ?? undefined,
      inAppPostComments: body?.notifyComments ?? undefined,
      inAppJobAlerts: body?.notifyJobAlerts ?? undefined,
      emailWeeklyDigest: body?.notifyNewsletters ?? undefined,
      unsubscribeFromAll: typeof body?.emailNotifications === 'boolean' ? !body.emailNotifications : undefined,
    },
  });

  return NextResponse.json({ success: true });
}
