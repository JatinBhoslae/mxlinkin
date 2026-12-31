import { Check, Circle, FileText, ScanLine } from 'lucide-react'
import { originalResumeTemplateId, resumeTemplates, type ResumeDraft } from '@/lib/resume-builder'
import type { assessResumeReadiness } from '@/lib/resume-match'
import { resumeContactParts, resumeDocumentSections, resumeSectionBlocks, resumeTemplateDesign } from '@/lib/resume-layout'

export function ResumeTemplateGallery({ templateId, onSelect, disabled, originalAvailable }: {
  templateId: string
  onSelect: (templateId: string) => void
  disabled?: boolean
  originalAvailable: boolean
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0 disabled:opacity-60">
      <legend className="mb-2 text-sm font-semibold text-slate-900">Resume templates</legend>
      <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3">
        {resumeTemplates.map(template => {
          const selected = template.id === templateId
          const original = template.id === originalResumeTemplateId
          const unavailable = original && !originalAvailable
          const descriptionId = `resume-template-${template.id}`
          return (
            <div key={template.id} id={`preview-${template.id}`} className={`relative min-w-0 scroll-mt-24 rounded-lg border p-1.5 transition ${selected ? 'border-linkedin-blue bg-blue-50' : 'border-slate-200 hover:border-blue-200 hover:bg-slate-50'}`}>
              <div aria-hidden="true" className="relative h-24 overflow-hidden rounded bg-slate-100">
                {original ? <div className="grid size-full place-items-center"><FileText size={25} className="text-linkedin-blue" /></div> : <div className="absolute top-1.5 left-1/2 w-[330px] origin-top -translate-x-1/2 scale-[0.25] rounded-sm border border-slate-300 bg-white shadow-sm">
                  <ResumeDocument resume={sample} templateId={template.id} thumbnail />
                </div>}
              </div>
              <p className="mt-1.5 text-center text-xs font-semibold text-slate-900">{template.name}</p>
              <span id={descriptionId} className={unavailable ? 'mt-0.5 block text-center text-[10px] leading-tight text-slate-600' : 'sr-only'}>{unavailable ? 'Upload your CV' : template.description}</span>
              <button type="button" aria-pressed={selected} aria-label={template.name} aria-describedby={descriptionId} onClick={() => onSelect(template.id)}
                className="absolute inset-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-linkedin-blue disabled:cursor-not-allowed" />
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}

const sample = {
  source: 'profile' as const,
  candidateName: 'Alex Morgan',
  contact: 'alex@example.com  |  Bengaluru, India',
  title: 'Sample Resume',
  sections: [
    { id: 'summary', type: 'summary', title: 'Professional Summary', content: 'Frontend developer focused on building accessible web experiences and reusable components.', order: 0, isVisible: true },
    { id: 'experience', type: 'experience', title: 'Experience', content: 'Frontend Developer at Northstar Studio\nJan 2023 – Present\n• Built reusable React components and worked with designers to improve the onboarding flow.\n• Added automated tests for key customer journeys.', order: 1, isVisible: true },
    { id: 'skills', type: 'skills', title: 'Skills', content: 'React, TypeScript, CSS, Accessibility, Git', order: 2, isVisible: true },
    { id: 'projects', type: 'projects', title: 'Projects', content: 'Accessible component library\nBuilt a responsive starter kit with keyboard-friendly navigation.', order: 3, isVisible: true },
    { id: 'education', type: 'education', title: 'Education', content: 'BSc in Computer Science', order: 4, isVisible: true },
  ],
}

const templateStyles = {
  professional: { header: 'mb-5 border-b pb-4 text-center', name: 'font-serif text-[28px] sm:text-[36px]', sections: 'space-y-4', heading: 'text-xs uppercase tracking-[0.12em]' },
  modern: { header: 'mb-6 border-b-4 px-4 py-5 sm:px-6 sm:py-6', name: 'text-2xl tracking-tight sm:text-[34px]', sections: 'space-y-5', heading: 'border-l-2 pl-2 text-sm' },
  minimal: { header: 'mb-3 border-b pb-2', name: 'text-2xl tracking-tight sm:text-[30px]', sections: 'space-y-2.5', heading: 'text-[13px]' },
  portfolio: { header: 'mb-5 border-l-4 px-4 py-4 sm:px-5', name: 'text-2xl tracking-tight sm:text-[32px]', sections: 'space-y-4', heading: 'text-sm' },
  executive: { header: 'mb-5 border-y-2 py-4', name: 'font-serif text-[29px] sm:text-[37px]', sections: 'space-y-4', heading: 'border-b pb-1 text-xs uppercase tracking-[0.12em]' },
} as const

function ResumeDocument({ resume, templateId, thumbnail = false }: {
  resume: Pick<ResumeDraft, 'candidateName' | 'contact' | 'title' | 'sections' | 'source'>
  templateId: string
  thumbnail?: boolean
}) {
  const design = resumeTemplateDesign(templateId)
  const styles = templateStyles[design.variant]
  const templateName = resumeTemplates.find(template => template.id === templateId)?.name ?? 'Professional'
  const sections = resumeDocumentSections(resume, templateId)
  const contact = resumeContactParts(resume.contact)
  return (
      <article aria-label={`${templateName} resume`} className={thumbnail ? 'min-h-[430px] bg-white p-4' : 'mx-auto min-h-[450px] w-full max-w-[640px] rounded-sm border border-slate-200 bg-white px-5 py-7 shadow-[0_12px_35px_rgba(15,23,42,0.09)] sm:px-9 sm:py-9'}>
        <header className={styles.header}
          style={{ backgroundColor: design.headerBackground, borderColor: design.ruleColor }}>
          <h3 className={`font-bold leading-tight [overflow-wrap:anywhere] ${styles.name}`} style={{ color: design.nameColor }}>{resume.candidateName || resume.title || 'Resume'}</h3>
          {contact.length > 0 && <ul className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs leading-5 [&>li]:min-w-0 [&>li]:max-w-full ${design.variant === 'professional' ? 'justify-center' : 'justify-start'}`} style={{ color: design.contactColor }}>
            {contact.map((part, index) => <li key={index} className="[overflow-wrap:anywhere]">{part}</li>)}
          </ul>}
        </header>
        <div className={styles.sections}>
          {sections.map(section => (
            <section key={section.id}>
              <h4 className={`mb-1.5 font-bold ${styles.heading}`} style={{ color: design.sectionColor, borderColor: design.ruleColor }}>{section.title}</h4>
              <div className={`space-y-1.5 text-slate-700 [overflow-wrap:anywhere] ${design.variant === 'minimal' ? 'text-xs leading-relaxed' : 'text-[13px] leading-[1.55]'}`}>
                {resumeSectionBlocks(section, resume.source).map((block, index) => block.kind === 'bullets' ? (
                  <ul key={index} className="list-disc space-y-1 pl-4 marker:text-slate-500">
                    {block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
                  </ul>
                ) : <p key={index} className={block.kind === 'entry' ? 'font-semibold text-slate-900' : block.kind === 'date' ? 'text-xs text-slate-500' : undefined}>{block.text}</p>)}
              </div>
            </section>
          ))}
          {sections.length === 0 && <p className="flex items-center gap-2 text-sm text-slate-500"><FileText size={16} /> Add content in the editor to preview your resume.</p>}
        </div>
      </article>
  )
}

export function ResumePreview({ draft, templateId }: { draft: Pick<ResumeDraft, 'candidateName' | 'contact' | 'title' | 'sections' | 'source'> | null; templateId: string }) {
  return (
    <div className="bg-[#edf1f5] p-3 sm:px-7 sm:py-6 lg:max-h-[max(15rem,calc(100dvh-10rem))] lg:overflow-y-auto lg:[scrollbar-gutter:stable]" role="region" aria-label="Resume document preview" tabIndex={0}>
      <ResumeDocument resume={draft ?? sample} templateId={templateId} />
    </div>
  )
}

export function ResumeReadinessPanel({ readiness }: { readiness?: ReturnType<typeof assessResumeReadiness> }) {
  if (!readiness) return <div className="px-5 py-10 text-center text-sm text-slate-600">Create a draft to see your ATS readiness score.</div>

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4" aria-live="polite">
        <div>
          <h3 className="font-semibold text-slate-900">ATS Readiness Score</h3>
          <p className="mt-1 text-sm text-slate-600">Estimated readiness based on readable resume content.</p>
        </div>
        <div className="flex shrink-0 items-baseline gap-1 rounded-lg bg-white px-3 py-2 text-linkedin-blue-dark"><span className="text-3xl font-bold tabular-nums">{readiness.readinessScore}</span><span className="text-sm">/ 100</span></div>
      </div>
      <div className="border-t border-slate-100 pt-4">
        <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><ScanLine size={16} /> Resume checks</h4>
        <ul className="divide-y divide-slate-100 text-sm text-slate-700">{readiness.checks.map(check => <li key={check.label} className="flex items-start gap-2 py-2">
          {check.passed ? <Check aria-label="Passed" size={16} className="mt-0.5 shrink-0 text-emerald-700" /> : <Circle aria-label="Review" size={14} className="mt-0.5 shrink-0 text-amber-700" />}
          <div className="min-w-0 flex-1">
            <p>{check.label}</p>
            {!check.passed && <p className="mt-0.5 text-xs text-slate-500">{check.guidance}</p>}
          </div>
          <span className="shrink-0 tabular-nums text-slate-600">{check.points}/{check.weight}</span>
        </li>)}</ul>
      </div>
    </div>
  )
}
