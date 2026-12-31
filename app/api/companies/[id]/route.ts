// QA remediation: company records, real posts/jobs/people and image handling.
import { validFounded, validImageReference, validWebsite } from '@/lib/qa-validation'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/companies/[id] - Get company details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const { id } = await params;

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            followers: true,
            jobs: { where: { status: "OPEN" } },
            posts: true
          }
        },
        followers: session?.user?.id
          ? {
              where: { userId: session.user.id },
              select: { id: true }
            }
          : undefined
      }
    });

    if (!company) {
      return NextResponse.json(
        { error: "Company not found" },
        { status: 404 }
      );
    }

    const companyAdmin = session?.user?.id
      ? await prisma.companyAdmin.findUnique({
          where: {
            companyId_userId: {
              companyId: id,
              userId: session.user.id
            }
          },
          select: { role: true }
        })
      : null;

    const isFollowing = Boolean(session?.user?.id && company.followers?.length);

    return NextResponse.json({
      company: {
        ...company,
        followers: undefined,
        isFollowing
      },
      permissions: {
        canEdit: Boolean(companyAdmin),
        canDelete: companyAdmin?.role === "OWNER"
      }
    });
  } catch (error) {
    console.error("Error fetching company:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PUT /api/companies/[id] - Update company
// QA remediation (PUT): company records, real posts/jobs/people and image handling.
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { id } = await params;

    // Check if user is company admin
    const isAdmin = await prisma.companyAdmin.findFirst({
      where: {
        companyId: id,
        userId: session.user.id
      }
    });

    if (!isAdmin) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      tagline,
      description,
      industry,
      companySize,
      location,
      headquarters,
      founded,
      website,
      logoUrl,
      bannerUrl,
      specialties
    } = body;

    if (!validFounded(founded) || !validWebsite(website) || !validImageReference(logoUrl) || !validImageReference(bannerUrl)) return NextResponse.json({ error: 'Enter a valid founding year, website and direct image URL.' }, { status: 400 });
    for (const url of [logoUrl, bannerUrl]) { if (typeof url === 'string' && url.startsWith('/uploads/')) { const owned = await prisma.upload.findFirst({ where: { filepath: url, userId: session.user.id, fileType: 'image' }, select: { id: true } }); if (!owned) return NextResponse.json({ error: 'Invalid image upload.' }, { status: 400 }); } }
    const company = await prisma.company.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(tagline !== undefined && { tagline }),
        ...(description !== undefined && { description }),
        ...(industry !== undefined && { industry }),
        ...(companySize !== undefined && { companySize }),
        ...(location !== undefined && { location }),
        ...(headquarters !== undefined && { headquarters }),
        ...(founded !== undefined && { founded }),
        ...(website !== undefined && { website }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(bannerUrl !== undefined && { bannerUrl }),
        ...(specialties && { specialties })
      },
      include: {
        _count: {
          select: {
            followers: true,
            jobs: true,
            posts: true
          }
        }
      }
    });

    return NextResponse.json({ company });
  } catch (error) {
    console.error("Error updating company:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/companies/[id] - Delete company
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { id } = await params;

    // Check if user is company owner
    const isOwner = await prisma.companyAdmin.findFirst({
      where: {
        companyId: id,
        userId: session.user.id,
        role: "OWNER"
      }
    });

    if (!isOwner) {
      return NextResponse.json(
        { error: "Only company owners can delete companies" },
        { status: 403 }
      );
    }

    await prisma.company.delete({
      where: { id }
    });

    return NextResponse.json({ message: "Company deleted successfully" });
  } catch (error) {
    console.error("Error deleting company:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
