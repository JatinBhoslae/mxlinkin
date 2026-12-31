'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { AlertCircle, ArrowUpRight, Check, ChevronRight, Download, FileText, FileUp, FolderOpen, LoaderCircle, Plus, ScanLine, Trash2, UserRound } from 'lucide-react'
import { maxResumeFileBytes, originalResumeMimeType, originalResumeTemplateId, resumeSections, resumeTemplates, visibleResumeSections, type ResumeDraft, type ResumeOriginalFile } from '@/lib/resume-builder'
import { assessResumeReadiness } from '@/lib/resume-match'
import { OriginalResumePreview } from './_original-preview'
import { ResumePreview, ResumeReadinessPanel, ResumeTemplateGallery } from './_preview'

const inputClass = 'platform-input mt-1.5 w-full rounded-lg px-3 py-2.5 text-sm'
const primaryClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-linkedin-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-linkedin-blue-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-linkedin-blue disabled:cursor-not-allowed disabled:opacity-55'
const secondaryClass = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-55'

async function api(url: string, options?: RequestInit) {
  const response = await fetch(url, { cache: 'no-store', ...options })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new Error(payload?.error || 'Something went wrong. Try again.')
  }
  return response
}

function jsonRequest(method: string, payload: object): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
}

function completeSections(draft: ResumeDraft) {
  const sections = [...draft.sections].sort((a, b) => a.order - b.order)
  for (const { id, title } of resumeSections) {
    if (!sections.some(section => section.id === id)) sections.push({ id, title, type: id, content: '', isVisible: true, order: sections.length })
  }
  return { ...draft, sections }
}

function ProfileOriginalPreview() {
  const [profile, setProfile] = useState<ResumeDraft | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api('/api/resume/profile-preview', { signal: controller.signal })
      .then(response => response.json())
      .then(data => { if (!controller.signal.aborted) setProfile(data) })
      .catch(issue => { if (!controller.signal.aborted) setError(issue.message) })
    return () => controller.abort()
  }, [])
  if (error) return <p role="alert" className="p-5 text-sm text-rose-700">{error}</p>
  if (!profile) return <p role="status" className="p-5 text-sm text-slate-600">Loading your profile…</p>
  return <ResumePreview draft={{ ...profile, source: 'profile' }} templateId={originalResumeTemplateId} />
}

export default function ResumeBuilderPage() {
  const [resumes, setResumes] = useState<ResumeDraft[]>([])
  const [draft, setDraft] = useState<ResumeDraft | null>(null)
  const [source, setSource] = useState<'profile' | 'upload'>('profile')
  const [imported, setImported] = useState<{ file: File; original: ResumeOriginalFile; text: string; usedOcr: boolean; role?: string } | null>(null)
  const [templateId, setTemplateId] = useState<string>(originalResumeTemplateId)
  const [sectionId, setSectionId] = useState<string>('summary')
  const [view, setView] = useState<'preview' | 'match'>('preview')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const workspace = useRef<HTMLDivElement>(null)
  const previewPanel = useRef<HTMLElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    api('/api/resume/generated', { signal: controller.signal })
      .then(response => response.json())
      .then(data => { if (!controller.signal.aborted) setResumes(data) })
      .catch(issue => { if (!controller.signal.aborted) setError(issue.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  function showDraft(resume: ResumeDraft) {
    setDraft(completeSections(resume))
    setSectionId(resume.sections[0]?.id ?? 'summary')
    setDirty(false)
    setView('preview')
    workspace.current?.scrollIntoView({ block: 'start' })
  }

  function remember(resume: ResumeDraft) {
    setResumes(items => [resume, ...items.filter(item => item.id !== resume.id)])
  }

  async function run(action: string, work: () => Promise<void>) {
    setBusy(action)
    setError('')
    setStatus('')
    try {
      await work()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Something went wrong. Try again.')
    } finally {
      setBusy('')
    }
  }

  function edit(values: Partial<ResumeDraft>) {
    setDraft(current => current ? { ...current, ...values } : null)
    setDirty(true)
    setStatus('')
  }

  function selectTemplate(id: string) {
    if (id === originalResumeTemplateId && !originalFile && !isProfileSource) {
      if (draft) {
        void run('new', async () => {
          if (dirty) await save()
          setDraft(null)
          setImported(null)
          setSource('upload')
          setTemplateId(id)
          setView('preview')
          requestAnimationFrame(() => document.getElementById('resume-file')?.focus())
        })
      } else {
        flushSync(() => {
          setSource('upload')
          setTemplateId(id)
          setView('preview')
        })
        document.getElementById('resume-file')?.click()
      }
      return
    }
    if (draft) {
      if (draft.templateId !== id) edit({ templateId: id })
    } else {
      setTemplateId(id)
    }
    setView('preview')
    requestAnimationFrame(() => {
      const panel = previewPanel.current
      if (!panel) return
      const { top } = panel.getBoundingClientRect()
      if (top < 70 || top > window.innerHeight * 0.55) panel.scrollIntoView({ block: 'start' })
    })
  }

  async function importFile(file?: File) {
    if (!file) return
    setImported(null)
    await run('upload', async () => {
      const mimeType = originalResumeMimeType(file.name)
      if (!mimeType || !file.size) throw new Error('Choose a valid PDF or DOCX file.')
      if (file.size > maxResumeFileBytes) throw new Error('Choose a resume under 7 MB.')
      const uploaded = { file, original: { name: file.name, mimeType }, text: '', usedOcr: false }
      setImported(uploaded)
      const payload = new FormData()
      payload.append('file', file)
      const response = await api('/api/resume/parse', { method: 'POST', body: payload })
      const data = await response.json() as { text: string; summary?: { headline?: string }; meta?: { usedOcr?: boolean } }
      if (data.text.length > 40_000) throw new Error('This resume has more than 40,000 characters. Upload a shorter version.')
      setImported({ ...uploaded, text: data.text, usedOcr: data.meta?.usedOcr ?? false, role: data.summary?.headline })
    })
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run('create', async () => {
      let request: RequestInit
      if (source === 'upload' && imported) {
        const form = new FormData()
        form.append('templateId', selectedTemplate.id)
        form.append('importedText', imported.text)
        form.append('file', imported.file)
        request = { method: 'POST', body: form }
      } else {
        request = jsonRequest('POST', { templateId: selectedTemplate.id, source })
      }
      const response = await api('/api/resume/generate', request)
      const resume = await response.json() as ResumeDraft
      remember(resume)
      showDraft(resume)
      setStatus('Draft created. Review your details before downloading.')
    })
  }

  async function save() {
    if (!draft) return null
    const response = await api(`/api/resume/generated/${draft.id}`, jsonRequest('PATCH', {
      title: draft.title ?? 'My Resume', candidateName: draft.candidateName ?? '', contact: draft.contact ?? '',
      templateId: draft.templateId, sections: draft.sections,
    }))
    const saved = await response.json() as ResumeDraft
    setDraft(saved)
    remember(saved)
    setDirty(false)
    return saved
  }

  function saveAndCheck() {
    void run('save', async () => {
      await save()
      setView('match')
      setStatus('Resume saved.')
      if (view !== 'match') previewPanel.current?.scrollIntoView({ block: 'start' })
    })
  }

  function openDraft(id: string) {
    void run('open', async () => {
      if (dirty) await save()
      const response = await api(`/api/resume/generated/${id}`)
      showDraft(await response.json())
    })
  }

  function deleteDraft(item: ResumeDraft) {
    const title = item.title || 'Untitled resume'
    if (!window.confirm(`Delete “${title}”? This permanently removes the saved draft.`)) return

    void run(`delete-${item.id}`, async () => {
      await api(`/api/resume/generated/${item.id}`, { method: 'DELETE' })
      setResumes(items => items.filter(resume => resume.id !== item.id))
      if (draft?.id === item.id) {
        setDraft(null)
        setDirty(false)
        setView('preview')
      }
      setStatus('Draft deleted.')
    })
  }

  function startNew() {
    void run('new', async () => {
      if (dirty) await save()
      setDraft(null)
      setView('preview')
    })
  }

  function download() {
    void run('download', async () => {
      const saved = dirty ? await save() : draft
      if (!saved) return
      const response = await api(`/api/resume/generated/${saved.id}/download/file`)
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      const fileName = saved.templateId === originalResumeTemplateId ? saved.originalFile?.name : undefined
      link.download = fileName ?? /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'resume.pdf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30_000)
    })
  }

  const selectedSection = draft?.sections.find(section => section.id === sectionId)
  const locked = loading || !!busy
  const pendingOriginal = !draft && source === 'upload' ? imported : null
  const originalFile = draft?.originalFile ?? pendingOriginal?.original
  const requestedTemplate = draft?.templateId ?? templateId
  const isProfileSource = draft ? draft.source !== 'upload' : source === 'profile'
  const originalAvailable = isProfileSource || !!originalFile
  const currentTemplate = requestedTemplate === originalResumeTemplateId && !originalAvailable ? resumeTemplates[0].id : requestedTemplate
  const selectedTemplate = resumeTemplates.find(template => template.id === currentTemplate) ?? resumeTemplates[0]
  const isOriginal = selectedTemplate.id === originalResumeTemplateId
  const showOriginalFile = isOriginal && !isProfileSource
  const canGenerate = source === 'profile' || (isOriginal ? !!originalFile : !!imported?.text)
  const canDownload = showOriginalFile ? !!originalFile : !!draft && visibleResumeSections(draft).length > 0
  const readiness = useMemo(() => draft && view === 'match' ? assessResumeReadiness(draft) : undefined, [draft, view])

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-5 px-4 text-slate-900 sm:px-6">
      <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-linear-to-r from-white via-white to-[#eaf4ff] px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-linkedin-blue text-white shadow-md shadow-blue-100"><FileText aria-hidden="true" size={24} /></span>
          <div><h1 className="text-xl font-bold tracking-tight sm:text-[28px]">Resume Builder</h1><p className="mt-1 text-sm text-slate-600">Draft, tailor and download your resume.</p></div>
        </div>
        <a href="#saved-resumes" className={secondaryClass}><FolderOpen size={16} /> Saved resumes <ArrowUpRight size={15} /></a>
      </header>

      {error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><AlertCircle size={17} className="shrink-0" />{error}</p>}
      {status && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check size={17} className="shrink-0" />{status}</p>}

      <div ref={workspace} className="grid scroll-mt-24 items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        <aside aria-label="Resume builder sidebar" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold">{draft ? 'Edit resume' : 'Create a resume'}</h2>
            {draft && <button type="button" onClick={startNew} disabled={locked} className="inline-flex items-center gap-1 text-sm font-semibold text-linkedin-blue hover:underline disabled:opacity-55"><Plus size={16} /> New</button>}
          </div>

          {!draft ? <form onSubmit={create} className="space-y-5 p-5">
            <fieldset disabled={locked} className="space-y-3 disabled:opacity-60">
              <legend className="mb-2 text-sm font-semibold">Start with</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { id: 'profile', label: 'My profile', Icon: UserRound }, { id: 'upload', label: 'Upload resume', Icon: FileUp },
                ] as const).map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={source === id} onClick={() => {
                  setSource(id)
                }}
                  className={`flex flex-wrap items-center justify-center gap-2 rounded-lg border px-2 py-3 text-sm font-semibold transition ${source === id ? 'border-linkedin-blue bg-blue-50 text-linkedin-blue-dark' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50'}`}><Icon size={16} />{label}</button>)}
              </div>
              {source === 'upload' && <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-slate-900">
                <label className="block text-sm font-semibold" htmlFor="resume-file">PDF or DOCX <span className="font-normal text-slate-600">up to 7 MB</span></label>
                <input id="resume-file" type="file" accept=".pdf,.docx" onChange={event => { void importFile(event.target.files?.[0]); event.target.value = '' }} className="mt-2 w-full text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-blue-100 file:px-2.5 file:py-1.5 file:font-semibold file:text-linkedin-blue-dark" />
                {busy === 'upload' && <p role="status" className="mt-2 text-xs text-slate-600">Reading your resume… Scans may take a little longer.</p>}
                {imported && <p className="mt-2 flex items-center gap-1 break-all text-xs font-medium text-emerald-700"><Check size={14} className="shrink-0" />{imported.file.name}</p>}
                {imported?.role && <p className="mt-1 break-words text-xs text-slate-700">Role from resume <span className="font-semibold">{imported.role}</span></p>}
                {imported?.usedOcr && <p className="mt-1 text-xs text-slate-600">Text read from the scan. Review it in the draft.</p>}
              </div>}
            </fieldset>

            <ResumeTemplateGallery templateId={selectedTemplate.id} onSelect={selectTemplate} disabled={locked} originalAvailable={originalAvailable} />

            <button type="submit" className={`${primaryClass} w-full`} disabled={locked || !canGenerate}>{busy === 'create' ? <LoaderCircle size={17} className="animate-spin" /> : <FileText size={17} />} {busy === 'create' ? 'Creating resume…' : showOriginalFile ? 'Save original' : 'Generate Resume'}</button>
          </form> : <fieldset disabled={locked} className="space-y-4 p-5 disabled:opacity-65">
            <ResumeTemplateGallery templateId={selectedTemplate.id} onSelect={selectTemplate} originalAvailable={originalAvailable} />
            <label className="block text-sm font-semibold">Resume title<input value={draft.title ?? ''} onChange={event => edit({ title: event.target.value })} maxLength={120} className={inputClass} /></label>
            {showOriginalFile ? <p className="text-sm text-slate-600">Choose another template to edit the resume content.</p> : <>
              <label className="block text-sm font-semibold">Name<input value={draft.candidateName ?? ''} onChange={event => edit({ candidateName: event.target.value })} maxLength={120} className={inputClass} /></label>
              <label className="block text-sm font-semibold">Contact details<input value={draft.contact ?? ''} onChange={event => edit({ contact: event.target.value })} maxLength={500} className={inputClass} /></label>
              <label className="block text-sm font-semibold">Section<select aria-label="Section" value={sectionId} onChange={event => setSectionId(event.target.value)} className={inputClass}>{draft.sections.map(section => <option key={section.id} value={section.id}>{section.title}</option>)}</select></label>
              {selectedSection && <div>
                <label className="block text-sm font-semibold">{selectedSection.title}<textarea value={selectedSection.content ?? ''} maxLength={40_000} rows={6} onChange={event => edit({ sections: draft.sections.map(section => section.id === sectionId ? { ...section, content: event.target.value } : section) })} className={inputClass} /></label>
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={selectedSection.isVisible} onChange={event => edit({ sections: draft.sections.map(section => section.id === sectionId ? { ...section, isVisible: event.target.checked } : section) })} className="accent-linkedin-blue" /> Show in resume</label>
              </div>}
              {draft.targetRole && <p className="break-words text-sm text-slate-600">Resume role <span className="font-semibold text-slate-900">{draft.targetRole}</span></p>}
            </>}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={primaryClass} onClick={saveAndCheck}><ScanLine size={16} />{busy === 'save' ? 'Saving…' : 'Save & check ATS'}</button>
              {dirty && <span className="text-xs text-slate-500">Unsaved changes</span>}
            </div>
          </fieldset>}
        </aside>

        <section ref={previewPanel} className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:sticky lg:top-24">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3 sm:px-4">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Resume view">
              {([
                { id: 'preview', label: draft ? 'Preview' : 'Template preview' }, { id: 'match', label: 'ATS score' },
              ] as const).map(item => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm ${view === item.id ? 'bg-white text-linkedin-blue-dark shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>{item.label}</button>)}
            </div>
            {draft && <button type="button" onClick={download} className={secondaryClass} disabled={locked || !canDownload}><Download size={16} />{busy === 'download' ? 'Preparing download…' : showOriginalFile ? 'Download original' : 'Download PDF'}</button>}
          </div>
          {view === 'match' ? <ResumeReadinessPanel readiness={readiness} /> : showOriginalFile ? (
            <OriginalResumePreview key={draft?.id ?? pendingOriginal?.file.name} file={originalFile} uploadedFile={pendingOriginal?.file} resumeId={draft?.id} />
          ) : isOriginal && !draft ? <ProfileOriginalPreview /> : <ResumePreview key={currentTemplate} draft={draft} templateId={currentTemplate} />}
        </section>
      </div>

      <section id="saved-resumes" className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Saved resumes</h2>{resumes.length > 0 && <span className="text-sm text-slate-500">{resumes.length} {resumes.length === 1 ? 'draft' : 'drafts'}</span>}</div>
        {loading ? <p className="flex items-center gap-2 px-5 py-5 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={17} /> Loading drafts…</p> : resumes.length === 0 ? <p className="px-5 py-5 text-sm text-slate-600">Your drafts will appear here when you create a resume.</p> : <ul className="divide-y divide-slate-100">
          {resumes.map(item => <li key={item.id} className="flex items-center gap-2 pr-4 transition hover:bg-slate-50 sm:pr-5">
            <button type="button" onClick={() => openDraft(item.id)} disabled={locked || draft?.id === item.id} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left disabled:cursor-default sm:pl-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-linkedin-blue"><FileText size={17} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.title || 'Untitled resume'}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{resumeTemplates.find(template => template.id === item.templateId)?.name || 'Professional'} · {new Date(item.updatedAt).toLocaleDateString()}</span></span>
              {draft?.id === item.id ? <span className="text-xs font-semibold text-linkedin-blue">Open</span> : <ChevronRight aria-hidden="true" size={17} className="text-slate-400" />}
            </button>
            <button
              type="button"
              onClick={() => deleteDraft(item)}
              disabled={locked}
              aria-label={`Delete ${item.title || 'Untitled resume'}`}
              title="Delete draft"
              className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-600 disabled:opacity-50"
            >
              {busy === `delete-${item.id}` ? <LoaderCircle aria-hidden="true" size={17} className="animate-spin" /> : <Trash2 aria-hidden="true" size={17} />}
            </button>
          </li>)}
        </ul>}
      </section>
    </main>
  )
}
