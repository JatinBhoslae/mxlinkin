import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ surveyId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { surveyId } = await params;
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: {
      questions: {
        include: { options: true },
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!survey) {
    return NextResponse.json({ error: 'Survey not found' }, { status: 404 });
  }
  if (survey.creatorId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const duplicated = await prisma.survey.create({
    data: {
      title: `${survey.title} (Copy)`,
      description: survey.description,
      creatorId: session.user.id,
      status: 'DRAFT',
      allowAnonymous: survey.allowAnonymous,
      maxResponses: survey.maxResponses,
      startDate: survey.startDate,
      endDate: survey.endDate,
      questions: {
        create: survey.questions.map((question) => ({
          questionText: question.questionText,
          questionType: question.questionType,
          description: question.description,
          isRequired: question.isRequired,
          order: question.order,
          options: {
            create: question.options.map((option) => ({
              optionText: option.optionText,
              order: option.order,
              value: option.value,
            })),
          },
        })),
      },
    },
  });

  return NextResponse.json({ success: true, survey: duplicated }, { status: 201 });
}
