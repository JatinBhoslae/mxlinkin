import { visibleResumeSections, type originalResumeTemplateId, type ResumeDraft, type ResumeSection, type resumeTemplates } from './resume-builder'

export type ResumeBlock = { kind: 'paragraph' | 'entry' | 'date'; text: string } | { kind: 'bullets'; items: string[] }

const designs = {
  'default-template': { variant: 'professional', headerBackground: '#FFFFFF', nameColor: '#17263A', contactColor: '#475569', sectionColor: '#182739', ruleColor: '#A8B5C4' },
  'modern-template': { variant: 'modern', headerBackground: '#10365D', nameColor: '#FFFFFF', contactColor: '#E7F0FC', sectionColor: '#0A559F', ruleColor: '#378FE9' },
  'minimal-template': { variant: 'minimal', headerBackground: '#FFFFFF', nameColor: '#20252D', contactColor: '#4B5563', sectionColor: '#303743', ruleColor: '#D5D9DE' },
  'portfolio-template': { variant: 'portfolio', headerBackground: '#E7F6F2', nameColor: '#114238', contactColor: '#345C55', sectionColor: '#146A58', ruleColor: '#278E78' },
  'executive-template': { variant: 'executive', headerBackground: '#FFFFFF', nameColor: '#3B2933', contactColor: '#55464C', sectionColor: '#552B42', ruleColor: '#A77B43' },
} as const satisfies Record<Exclude<typeof resumeTemplates[number]['id'], typeof originalResumeTemplateId>, unknown>

export function resumeTemplateDesign(templateId: string) {
  return Object.hasOwn(designs, templateId) ? designs[templateId as keyof typeof designs] : designs['default-template']
}

export function resumeDocumentSections(resume: Pick<ResumeDraft, 'sections'>, templateId: string) {
  const sections = visibleResumeSections(resume)
  if (templateId !== 'portfolio-template') return sections

  const featured = new Set(['summary', 'projects'])
  return [
    ...sections.filter(section => section.type === 'summary'),
    ...sections.filter(section => section.type === 'projects'),
    ...sections.filter(section => !featured.has(section.type)),
  ]
}

const bullet = /^(?:[•◦▪‣·∙+*–—-]|\.|\d+[.)])\s+(.+)/u
const dateLine = /^(?:[\p{L}]{3,9}\s+)?(?:19|20)\d{2}(?:\s*[-–—]\s*(?:present|current|(?:[\p{L}]{3,9}\s+)?(?:19|20)\d{2}))?$/iu
const datedEntry = /\((?:[\p{L}]{3,9}\s+)?(?:19|20)\d{2}\s*[-–—]/iu
const certificationBoundary = /(\((?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(?:19|20)\d{2}\))\s+(?=[\p{L}\p{N}])/giu
const skillCategoryBoundary = /(^|(?<![•◦▪‣·∙+*–—-]|\d[.)])\s+)((?:front[ -]?end|back[ -]?end|mobile|databases?|integrations?|tools\s*(?:&|and)\s*deployment|deployment|frameworks?|programming languages|devops|testing|cloud)(?:\s*\([^():\n]+\))?\s*:)/gi

function importedCertifications(content: string): ResumeBlock[] {
  const items = content.split(/\n(?: *\n)+/).flatMap(group => {
    const lines = group.split('\n').map(line => line.trim()).filter(Boolean)
    return lines.reduce<string[]>((entries, line) => {
      const last = entries.at(-1)
      if (last && /^(?:\(|\p{Ll})/u.test(line)) entries[entries.length - 1] = `${last} ${line}`
      else entries.push(bullet.exec(line)?.[1] ?? line)
      return entries
    }, []).flatMap(entry => entry.replace(certificationBoundary, '$1\n').split('\n'))
  })
  return items.length ? [{ kind: 'bullets', items }] : []
}

export function resumeContactParts(contact?: string) {
  return contact?.split(/[|\r\n]+/).map(part => part.trim()).filter(Boolean) ?? []
}

export function resumeSectionBlocks(section: ResumeSection, source?: 'upload' | 'profile'): ResumeBlock[] {
  const content = section.content?.replace(/\r\n?/g, '\n').replace(/[\t\u00a0 ]+/g, ' ').trim() ?? ''
  if (source === 'upload' && section.type === 'certifications') return importedCertifications(content)
  const separatedContent = section.type === 'skills'
    ? content.replace(skillCategoryBoundary, (_, space: string, label: string) => (space ? '\n\n' : '') + label.replace(/\s+/g, ' '))
    : content
  const groups = separatedContent.split(/\n(?: *\n)+/)
  const importedProjects = source === 'upload' && section.type === 'projects'
  const structured = ['experience', 'education', 'projects', 'certifications'].includes(section.type)
  const blocks: ResumeBlock[] = []
  for (const group of groups) {
    let previous: ResumeBlock | undefined
    for (const rawLine of group.split('\n')) {
      const line = rawLine.trim()
      if (!line) continue
      const projectTitle = importedProjects && !previous && line.length <= 90 && !/[.!?]$/.test(line)
      const item = bullet.exec(line)?.[1] ?? (importedProjects && !projectTitle && (!previous || previous.kind === 'entry') ? line : undefined)
      const isDate = structured && dateLine.test(line)
      const isEntry = structured && (datedEntry.test(line) || (!previous && line.length <= 110 && /\bat\b/i.test(line) && !/[.!?]$/.test(line)))
      if (item) {
        const list = previous ?? (importedProjects ? blocks.at(-1) : undefined)
        if (list?.kind === 'bullets') {
          list.items.push(item)
          previous = list
        } else {
          previous = { kind: 'bullets', items: [item] }
          blocks.push(previous)
        }
      } else if (isDate || isEntry || projectTitle) {
        previous = { kind: isDate ? 'date' : 'entry', text: line }
        blocks.push(previous)
      } else if (source === 'upload' && previous?.kind === 'bullets') {
        previous.items[previous.items.length - 1] += ` ${line}`
      } else if (previous?.kind === 'paragraph' && (source === 'upload' || section.type === 'summary')) {
        previous.text += ` ${line}`
      } else {
        previous = { kind: 'paragraph', text: line }
        blocks.push(previous)
      }
    }
  }
  return blocks
}
