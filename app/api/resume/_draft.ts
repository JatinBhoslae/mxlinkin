import { prisma } from '@/lib/db'
import { resumeSections, type ResumeSection } from '@/lib/resume-builder'
import { detectResumeRole } from '@/lib/resume-role'

function sectionsFrom(content: Record<string, string>) {
  return resumeSections.map<ResumeSection>(({ id, title }, order) => ({ id, title, type: id, order, content: content[id] ?? '', isVisible: true }))
}

const month = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })

function dateRange(start: Date | null, end: Date | null, current = false) {
  return [start && month.format(start), current ? 'Present' : end && month.format(end)].filter(Boolean).join(' – ')
}

export async function getProfileDraft(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true, email: true,
      profile: { select: {
        currentPosition: true, headline: true, about: true, bio: true, location: true, website: true, contactEmail: true, contactPhone: true,
        experiences: { orderBy: { startDate: 'desc' }, select: { title: true, company: true, startDate: true, endDate: true, isCurrent: true, description: true } },
        educations: { orderBy: { endDate: 'desc' }, select: { school: true, degree: true, fieldOfStudy: true, startDate: true, endDate: true } },
        skills: { orderBy: { name: 'asc' }, select: { name: true } },
        projects: { orderBy: { createdAt: 'desc' }, select: { name: true, description: true, url: true } },
      } },
    },
  })
  if (!user) return null
  const profile = user.profile
  const latestRole = profile?.experiences[0]
  const currentRole = profile?.experiences.find(experience => experience.isCurrent)
  const role = profile?.currentPosition?.trim() || currentRole?.title.trim()
    || detectResumeRole(profile?.headline ?? '') || latestRole?.title.trim()
  const summary = profile?.about || profile?.bio || profile?.headline || (latestRole ? `${latestRole.title} at ${latestRole.company}` : '')
  return {
    role: role?.slice(0, 100).trim(),
    candidateName: (user.name ?? '').slice(0, 120),
    contact: [profile?.contactEmail || user.email, profile?.contactPhone, profile?.location, profile?.website].filter(Boolean).join(' | ').slice(0, 500),
    sections: sectionsFrom({
      summary: summary.slice(0, 40_000),
      experience: (profile?.experiences.map(item => [
        [item.title, item.company].join(' at '), dateRange(item.startDate, item.endDate, item.isCurrent), item.description,
      ].filter(Boolean).join('\n')).join('\n\n') ?? '').slice(0, 40_000),
      education: (profile?.educations.map(item => [
        [item.degree, item.fieldOfStudy].filter(Boolean).join(', '), item.school, dateRange(item.startDate, item.endDate),
      ].filter(Boolean).join('\n')).join('\n\n') ?? '').slice(0, 40_000),
      skills: (profile?.skills.map(skill => skill.name).join(', ') ?? '').slice(0, 40_000),
      projects: (profile?.projects.map(item => [item.name, item.description, item.url].filter(Boolean).join('\n')).join('\n\n') ?? '').slice(0, 40_000),
    }),
  }
}

const headings: Record<string, string> = {
  'professional summary': 'summary', 'career summary': 'summary', summary: 'summary', profile: 'summary', objective: 'summary',
  'work experience': 'experience', 'professional experience': 'experience', 'employment history': 'experience', experience: 'experience',
  education: 'education', qualifications: 'education', skills: 'skills', 'technical skills': 'skills', 'core skills': 'skills',
  projects: 'projects', 'personal projects': 'projects', certifications: 'certifications', awards: 'awards', languages: 'languages',
}

export function getImportedDraft(text: string) {
  const lines = text.replace(/\r\n?/g, '\n').trim().split('\n')
  const first = lines[0].trim()
  const role = detectResumeRole(text)
  const candidateName = /^[\p{L}\p{M} .’'-]{2,80}$/u.test(first) && first.toLowerCase() !== role?.toLowerCase() && !Object.hasOwn(headings, first.toLowerCase()) ? lines.shift()!.trim() : ''
  const contact: string[] = []
  const content: Record<string, string[]> = Object.create(null)
  let section = 'summary'
  let inHeader = true
  for (const line of lines) {
    const heading = headings[line.trim().replace(/:$/, '').toLowerCase()]
    if (typeof heading === 'string') {
      section = heading
      inHeader = false
      continue
    }
    if (inHeader && line.length < 150 && /[\w.+-]+@[\w.-]+\.[a-z]{2,}|https?:\/\/|(?:\d[\s+().-]*){9,}/i.test(line)) {
      contact.push(line.trim())
      continue
    }
    if (line.length >= 150 || (content.summary?.filter(Boolean).length ?? 0) >= 2) inHeader = false
    const linesInSection = content[section] ??= []
    linesInSection.push(line)
  }
  const sections = sectionsFrom(Object.fromEntries(Object.entries(content).map(([key, value]) => [key, value.join('\n').trim()])))
  for (const id of ['certifications', 'awards', 'languages']) {
    const value = content[id]?.join('\n').trim()
    if (value) sections.push({ id, title: id[0].toUpperCase() + id.slice(1), type: id, content: value, order: sections.length, isVisible: true })
  }
  return { candidateName, contact: contact.join(' | ').slice(0, 500), sections, role }
}
