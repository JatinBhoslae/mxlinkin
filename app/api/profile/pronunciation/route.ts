// Pronunciation Audio API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { getStorage } from '@/lib/storage';
import { randomUUID } from 'crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST /api/profile/pronunciation - Upload pronunciation audio
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
    }

    const body = await req.json();
    const { audioUrl, audioBlob } = body;

    // If audio blob is provided, upload to S3
    let uploadedUrl = audioUrl;

    if (audioBlob) {
      try {
        const storageContext = getStorage();
        if (!storageContext.enabled) {
          // If S3 disabled, still accept but just store the blob reference
          // In production, you'd want to use a local file storage fallback
          return NextResponse.json(
        { error: 'Storage is disabled. Please configure S3.' },
        { status: 503 }
      );
        }

        const storage = storageContext;
        // Convert base64 blob to buffer
        const buffer = Buffer.from(audioBlob.split(',')[1], 'base64');
        const key = `pronunciations/${session.user.id}/${randomUUID()}.mp3`;

        // Upload to S3
        await storage.client.send(
          new PutObjectCommand({
            Bucket: storage.config.bucket,
            Key: key,
            Body: buffer,
            ContentType: 'audio/mpeg'
          })
        );

        uploadedUrl = `https://${storage.config.bucket}.s3.${storage.config.region}.amazonaws.com/${key}`;
      } catch (error) {
        console.error('Failed to upload pronunciation audio:', error);
        return NextResponse.json(
          { error: 'Failed to upload audio to storage' },
          { status: 500 }
        );
      }
    }

    if (!uploadedUrl) {
      return NextResponse.json(
        { error: 'audioUrl or audioBlob is required' },
        { status: 400 }
      );
    }

    // Update profile with pronunciation URL
    const profile = await prisma.profile.update({
      where: { userId: session.user.id },

      data: { pronunciationAudioUrl: uploadedUrl },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    });

    return NextResponse.json(
      {
        success: true,
        profile,
        message: 'Pronunciation audio uploaded successfully'
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error uploading pronunciation audio:', error);
    return NextResponse.json(
        { error: 'Failed to upload pronunciation audio' },
        { status: 500 }
      );
  }
}

// GET /api/profile/pronunciation - Get pronunciation audio URL
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: {
        pronunciationAudioUrl: true,
        user: {
          select: {
            name: true
          }
        }
      }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      pronunciationAudioUrl: profile.pronunciationAudioUrl,
      userName: profile.user?.name
    });
  } catch (error) {
    console.error('Error fetching pronunciation audio:', error);
    return NextResponse.json(
        { error: 'Failed to fetch pronunciation audio' },
        { status: 500 }
      );
  }
}

// DELETE /api/profile/pronunciation - Delete pronunciation audio
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
    }

    const profile = await prisma.profile.update({
      where: { userId: session.user.id },

      data: { pronunciationAudioUrl: null },
      select: {
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Pronunciation audio deleted',
      profile
    });
  } catch (error) {
    console.error('Error deleting pronunciation audio:', error);
    return NextResponse.json(
        { error: 'Failed to delete pronunciation audio' },
        { status: 500 }
      );
  }
}