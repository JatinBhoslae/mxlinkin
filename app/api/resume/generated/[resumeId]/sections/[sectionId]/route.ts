import { auth } from '@/lib/api-auth'
import { assessResume } from '@/lib/resume-match'
import { NextResponse } from 'next/server'
import { changeResume } from '../../../../_runtime'

type Context = { params: Promise<{ resumeId: string; sectionId: string }> }

async function updateSection(request: Request, { params }: Context, mode: 'content' | 'visibility') {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeId, sectionId } = await params
  const body = await request.json().catch(() => ({}))
  if (typeof body?.content === 'string' && body.content.length > 40_000) {
    return NextResponse.json({ error: 'Section content is too long.' }, { status: 400 })
  }

  const resume = await changeResume(userId, resumeId, draft => {
    const section = draft.sections.find(item => item.id === sectionId)
    if (!section) return false
    if (mode === 'content' && typeof body?.content === 'string') section.content = body.content
    if (mode === 'visibility' && typeof body?.isVisible === 'boolean') section.isVisible = body.isVisible
    draft.match = assessResume(draft)
  })
  if (!resume) return NextResponse.json({ error: 'Resume or section not found' }, { status: 404 })
  return NextResponse.json(resume.sections.find(item => item.id === sectionId))
}

export async function PUT(request: Request, context: Context) {
  return updateSection(request, context, 'content')
}

export async function PATCH(request: Request, context: Context) {
  return updateSection(request, context, 'visibility')
}
