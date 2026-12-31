// Conversion Tracking API - Track marketing conversions
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const trackConversionSchema = z.object({
  eventType: z.string(),
  sourceId: z.string(),
  sourceType: z.string(),
  metadata: z.record(z.string(), z.any()).optional()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const data = trackConversionSchema.parse(body);

    const conversion = await prisma.conversionEvent.create({
      data: {
        eventType: data.eventType,
        sourceId: data.sourceId,
        sourceType: data.sourceType,
        userId: session.user.id,
        metadata: data.metadata ? JSON.stringify(data.metadata) : null
      }
    });

    return NextResponse.json({ 
      success: true, 
      conversion: { id: conversion.id }
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error tracking conversion:', error);
    return NextResponse.json(
        { error: 'Failed to track conversion' },
        { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const eventType = searchParams.get('eventType');
    const sourceId = searchParams.get('sourceId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const where: any = {};
    if (eventType) where.eventType = eventType;
    if (sourceId) where.sourceId = sourceId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [conversions, aggregates] = await Promise.all([
      prisma.conversionEvent.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 100
      }),
      prisma.conversionEvent.groupBy({
        by: ['eventType'],
        where,
        _count: true
      })
    ]);

    return NextResponse.json({
      success: true, 
      conversions,
      aggregates
    });
  } catch (error) {
    console.error('Error fetching conversions:', error);
    return NextResponse.json(
        { error: 'Failed to fetch conversions' },
        { status: 500 });
  }
}
