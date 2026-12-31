// Pronunciation Audio - Upload and manage name pronunciation
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { getStorage } from '@/lib/storage';
import { randomUUID } from 'crypto';
import { DeleteObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const formData = await req.formData();
  const audioFile = formData.get('audio') as File;

  if (!audioFile) {
    return NextResponse.json(
        { error: 'Audio file required' },
        { status: 400 });
  }

  // Validate audio file
  if (!audioFile.type.startsWith('audio/')) {
    return NextResponse.json(
        { error: 'Invalid file type. Must be audio.' },
        { status: 400 });
  }

  // Max 5MB
  if (audioFile.size > 5 * 1024 * 1024) {
    return NextResponse.json(
        { error: 'File too large. Max 5MB.' },
        { status: 400 });
  }

  const storageContext = getStorage();
  if (!storageContext.enabled) {
    return NextResponse.json(
      { error: 'Storage is disabled. Please configure S3.' },
      { status: 503 }
    );
  }

  const storage = storageContext;
  const extFromName = audioFile.name.split('.').pop()?.toLowerCase();
  const extension = extFromName && extFromName.length <= 10 ? extFromName : 'webm';
  const key = `pronunciations/${session.user.id}/${randomUUID()}.${extension}`;

  await storage.client.send(
    new PutObjectCommand({
      Bucket: storage.config.bucket,
      Key: key,
      Body: Buffer.from(await audioFile.arrayBuffer()),
      ContentType: audioFile.type || 'audio/webm',
    })
  );

  const audioUrl = `https://${storage.config.bucket}.s3.${storage.config.region}.amazonaws.com/${key}`;

  // Update profile with pronunciation audio
  const profile = await prisma.profile.upsert({
    where: { userId: session.user.id },
    create: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      pronunciationAudioUrl: audioUrl
    },
    update: {
      pronunciationAudioUrl: audioUrl
    }
  });

  return NextResponse.json({
    success: true,
    audioUrl: profile.pronunciationAudioUrl
  });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id }
  });

  if (!profile?.pronunciationAudioUrl) {
    return NextResponse.json(
        { error: 'No pronunciation audio found' },
        { status: 404 });
  }

  const storageContext = getStorage();
  if (storageContext.enabled) {
    try {
      const storage = storageContext;
      const parsedUrl = new URL(profile.pronunciationAudioUrl);
      const hostPrefix = `${storage.config.bucket}.s3.${storage.config.region}.amazonaws.com`;
      if (parsedUrl.host === hostPrefix) {
        const key = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ''));
        if (key) {
          await storage.client.send(
            new DeleteObjectCommand({
              Bucket: storage.config.bucket,
              Key: key,
            })
          );
        }
      }
    } catch (error) {
      console.warn('Failed to delete pronunciation audio object from storage:', error);
    }
  }

  await prisma.profile.update({
    where: { userId: session.user.id },

    data: {
      pronunciationAudioUrl: null
    }
  });

  return NextResponse.json({ success: true });
}
