import { auth } from '@/lib/api-auth';
import { unsaveJob } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// DELETE /api/saved-items/jobs/[jobId] - Unsave a job
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await unsaveJob(session.user.id, jobId);

    return NextResponse.json({
      success: true,
      message: 'Job unsaved successfully'
    });
  } catch (error) {
    console.error('Error unsaving job:', error);
    return NextResponse.json(
      { error: 'Failed to unsave job' },
      { status: 500 }
    );
  }
}
