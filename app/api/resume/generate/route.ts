import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { generateResumeSchema, originalResumeTemplateId, type ResumeDraft } from '@/lib/resume-builder'
import { assessResume, prioritizeResumeSkills } from '@/lib/resume-match'
import { getImportedDraft, getProfileDraft } from '../_draft'
import { readOriginalResume } from '../_original'
import { insertResume } from '../_runtime'

export async function POST(request: Request) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Sign in to create a resume.' }, { status: 401 })

  const multipart = request.headers.get('content-type')?.startsWith('multipart/form-data')
  const form = multipart ? await request.formData().catch(() => null) : null
  const payload = generateResumeSchema.safeParse(multipart ? {
    source: 'upload', templateId: form?.get('templateId') ?? undefined, importedText: form?.get('importedText'),
  } : await request.json().catch(() => null))
  if (!payload.success) return NextResponse.json({ error: 'Check the template and resume input lengths.' }, { status: 400 })
  const { templateId, source, importedText, jobDescription } = payload.data
  if (source === 'upload' && !importedText && templateId !== originalResumeTemplateId) {
    return NextResponse.json({ error: 'Upload a resume first.' }, { status: 400 })
  }
  const uploadedFile = form?.get('file')
  if ((multipart || (source === 'upload' && templateId === originalResumeTemplateId)) && !(uploadedFile instanceof File)) {
    return NextResponse.json({ error: 'Upload the original PDF or DOCX first.' }, { status: 400 })
  }
  const original = uploadedFile instanceof File ? await readOriginalResume(uploadedFile) : null
  if (original && 'error' in original) return NextResponse.json({ error: original.error }, { status: original.status })
  const uploaded = source === 'upload' ? getImportedDraft(importedText ?? '') : null
  const content = uploaded ?? await getProfileDraft(userId)
  if (!content) return NextResponse.json({ error: 'We could not load your profile.' }, { status: 404 })
  const targetRole = content.role ?? ''
  if (source === 'profile' && jobDescription) {
    const skills = content.sections.find(section => section.id === 'skills')
    if (skills?.content) skills.content = prioritizeResumeSkills(skills.content, jobDescription)
  }

  const now = new Date().toISOString()
  const title = targetRole ? `${targetRole} Resume` : content.candidateName ? `${content.candidateName} Resume` : original?.file.name.replace(/\.[^.]+$/, '') || 'My Resume'
  const draft: ResumeDraft = {
    candidateName: content.candidateName, contact: content.contact, sections: content.sections,
    id: crypto.randomUUID(), userId, templateId, targetRole, jobDescription, source,
    title: title.slice(0, 120),
    status: 'generated', generatedAt: now, updatedAt: now,
    originalFile: original?.file,
  }
  draft.match = assessResume(draft)
  return NextResponse.json(await insertResume(draft, original?.bytes), { status: 201 })
}
