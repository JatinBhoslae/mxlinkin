import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { 
      openToWork, 
      openToWorkJobTypes, 
      openToWorkRemote,
      openToWorkRoles,
      openToWorkLocations
    } = await req.json()

    // Update profile with open to work fields
    await prisma.profile.update({
      where: { userId: session.user.id },
      data: {
        openToWork: openToWork || false,
        openToWorkJobTypes: openToWorkJobTypes || [],
        openToWorkRemote: openToWorkRemote !== undefined ? openToWorkRemote : null,
        openToWorkRoles: openToWorkRoles || [],
        openToWorkLocations: openToWorkLocations || []
      }
    });

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Open to work update error:', error)
    return NextResponse.json(
        { error: 'Failed to update status' },
        { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: {
        openToWork: true,
        openToWorkJobTypes: true,
        openToWorkRemote: true,
        openToWorkRoles: true,
        openToWorkLocations: true
      }
    });

    if (!profile) {
      return NextResponse.json({
        openToWork: false,
        openToWorkJobTypes: [],
        openToWorkRemote: null,
        openToWorkRoles: [],
        openToWorkLocations: []
      });
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error('Open to work fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch status' },
      { status: 500 }
    );
  }
}
