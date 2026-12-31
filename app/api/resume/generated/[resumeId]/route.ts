import { auth } from '@/lib/api-auth'
import { editResumeSchema, originalResumeTemplateId } from '@/lib/resume-builder'
import { assessResume } from '@/lib/resume-match'
import { detectResumeRole } from '@/lib/resume-role'
import { NextResponse } from 'next/server'
import { changeResume, getResume, removeResume } from '../../_runtime'

type Context = { params: Promise<{ resumeId: string }> }

export async function GET(_request: Request, { params }: Context) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeId } = await params
  const resume = await getResume(userId, resumeId)
  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
  const targetRole = !resume.targetRole
    ? detectResumeRole(resume.sections.filter(section => section.type === 'summary' || section.type === 'experience')
      .map(section => `${section.title}\n${section.content ?? ''}`).join('\n'))
    : resume.targetRole
  return NextResponse.json({ ...resume, targetRole, match: assessResume(resume) })
}

export async function PATCH(request: Request, { params }: Context) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const payload = editResumeSchema.safeParse(await request.json().catch(() => null))
  if (!payload.success) return NextResponse.json({ error: 'Check the resume title and field lengths.' }, { status: 400 })
  if (new Set(payload.data.sections.map(section => section.id)).size !== payload.data.sections.length) {
    return NextResponse.json({ error: 'Resume sections must have unique IDs.' }, { status: 400 })
  }

  const { resumeId } = await params
  let missingOriginal = false
  const resume = await changeResume(userId, resumeId, draft => {
    if (payload.data.templateId === originalResumeTemplateId && draft.source === 'upload' && !draft.originalFile) {
      missingOriginal = true
      return false
    }
    Object.assign(draft, payload.data)
    draft.match = assessResume(draft)
  })
  if (missingOriginal) return NextResponse.json({ error: 'Upload the original CV to use this format.' }, { status: 422 })
  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
  return NextResponse.json(resume)
}

export async function DELETE(_request: Request, { params }: Context) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeId } = await params
  if (!await removeResume(userId, resumeId)) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
  return NextResponse.json({ success: true })
}
