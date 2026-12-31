import { z } from 'zod'

export const originalResumeTemplateId = 'original-template'
export const maxResumeFileBytes = 7 * 1024 * 1024
export const resumePdfMimeType = 'application/pdf'
export const resumeDocxMimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export type ResumeOriginalFile = {
  name: string
  mimeType: typeof resumePdfMimeType | typeof resumeDocxMimeType
}

export function originalResumeMimeType(fileName: string): ResumeOriginalFile['mimeType'] | undefined {
  if (/\.pdf$/i.test(fileName)) return resumePdfMimeType
  if (/\.docx$/i.test(fileName)) return resumeDocxMimeType
  return undefined
}

export const resumeTemplates = [
  { id: 'default-template', name: 'Professional', description: 'Centered name and classic section headings', previewUrl: '/resume/templates/default/preview' },
  { id: 'modern-template', name: 'Modern', description: 'Blue banner and accented section headings', previewUrl: '/resume/templates/modern/preview' },
  { id: 'minimal-template', name: 'Minimal', description: 'Compact monochrome layout', previewUrl: '/resume-builder#preview-minimal-template' },
  { id: 'portfolio-template', name: 'Portfolio', description: 'Teal accents with projects up front', previewUrl: '/resume-builder#preview-portfolio-template' },
  { id: 'executive-template', name: 'Executive', description: 'Bold serif name and gold rules', previewUrl: '/resume-builder#preview-executive-template' },
  { id: originalResumeTemplateId, name: 'Original', description: 'Preview your profile or keep the uploaded CV exactly as it is', previewUrl: '/resume-builder#preview-original-template' },
] as const

export const templateIdSchema = z.enum(resumeTemplates.map(template => template.id))
export const sectionSchema = z.object({
  id: z.string().max(80),
  type: z.string().max(80),
  title: z.string().trim().min(1).max(100),
  content: z.string().trim().max(40_000).optional(),
  order: z.number().int().min(0).max(100),
  isVisible: z.boolean(),
})

const targetFields = {
  targetRole: z.string().trim().max(120),
  jobDescription: z.string().trim().max(12_000),
}

export const generateResumeSchema = z.object({
  templateId: templateIdSchema.default('default-template'),
  source: z.enum(['profile', 'upload']).default('profile'),
  importedText: z.string().trim().max(40_000).optional(),
  jobDescription: targetFields.jobDescription.default(''),
})

export const editResumeSchema = z.object({
  targetRole: targetFields.targetRole.optional(),
  jobDescription: targetFields.jobDescription.optional(),
  templateId: templateIdSchema,
  title: z.string().trim().min(1).max(120),
  candidateName: z.string().trim().max(120),
  contact: z.string().trim().max(500),
  sections: z.array(sectionSchema).max(12),
})

export type ResumeSection = z.infer<typeof sectionSchema>
export type ResumeMatch = {
  score: number | null
  readinessScore: number
  matched: string[]
  missing: string[]
  checks: { label: string; passed: boolean }[]
  breakdown: { label: string; points: number; total: number }[]
}

export type ResumeDraft = {
  id: string
  userId: string
  templateId: string
  title?: string
  candidateName?: string
  contact?: string
  targetRole?: string
  jobDescription?: string
  source?: 'profile' | 'upload'
  status: string
  sections: ResumeSection[]
  downloadUrl?: string
  previewUrl?: string
  originalFile?: ResumeOriginalFile
  generatedAt: string
  updatedAt: string
  match?: ResumeMatch
}

export const resumeSections = [
  { id: 'summary', title: 'Professional Summary' },
  { id: 'experience', title: 'Experience' },
  { id: 'education', title: 'Education' },
  { id: 'skills', title: 'Skills' },
  { id: 'projects', title: 'Projects' },
] as const

export function visibleResumeSections(resume: Pick<ResumeDraft, 'sections'>) {
  return resume.sections.filter(section => section.isVisible && section.content?.trim()).sort((a, b) => a.order - b.order)
}
