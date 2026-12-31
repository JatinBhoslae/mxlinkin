import { visibleResumeSections, type ResumeDraft, type ResumeMatch } from './resume-builder'

const knownTerms = [
  'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Next.js', 'Node.js', 'Express', 'HTML', 'CSS', 'MERN',
  'Python', 'Django', 'Java', 'Spring Boot', 'C#', 'C++', '.NET', 'PHP', 'Laravel', 'Ruby', 'Go', 'Rust',
  'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'Terraform', 'Linux',
  'AWS', 'Azure', 'Google Cloud', 'Git', 'CI/CD', 'REST APIs', 'GraphQL', 'Playwright', 'Selenium',
  'unit testing', 'test automation', 'cybersecurity', 'data analysis', 'machine learning', 'Excel',
  'Power BI', 'Tableau', 'Salesforce', 'HubSpot', 'SAP', 'Figma', 'Adobe Photoshop', 'Google Analytics',
  'project management', 'stakeholder management', 'financial reporting', 'financial analysis',
  'accounting', 'budgeting', 'forecasting', 'customer service', 'customer support', 'lead generation',
  'digital marketing', 'SEO', 'content writing', 'copywriting', 'data entry', 'inventory management',
  'supply chain', 'quality assurance', 'recruitment', 'payroll', 'Agile', 'Scrum', 'communication',
  'team leadership', 'research', 'report writing', 'risk management', 'lesson planning',
]

const aliases: Record<string, string[]> = {
  JavaScript: ['js', 'ecmascript'], TypeScript: ['ts'], React: ['react.js', 'reactjs'], Vue: ['vue.js', 'vuejs'],
  'Next.js': ['nextjs'], 'Node.js': ['nodejs'], Express: ['expressjs'], PostgreSQL: ['postgres'], Kubernetes: ['k8s'],
  AWS: ['amazon web services'], 'Google Cloud': ['gcp', 'google cloud platform'],
  'REST APIs': ['rest api', 'restful api', 'restful apis'], Excel: ['ms excel', 'microsoft excel'],
  'C#': ['c sharp'], 'C++': ['cpp'], '.NET': ['dotnet'], Go: ['golang'],
}

const genericTerms = new Set(['requirements', 'skills', 'experience', 'required', 'preferred', 'qualifications', 'responsibilities', 'requirements and qualifications'])

function normalize(text: string) {
  return text.toLowerCase().replace(/\b(react|vue|node|next|express)\s*\.\s*js\b/g, '$1js').replace(/\.net\b/g, 'dotnet')
    .replace(/\+/g, ' plus ').replace(/#/g, ' sharp ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ')
}

function contains(haystack: string, term: string) {
  return ` ${haystack} `.includes(` ${normalize(term)} `)
}

function matches(text: string, term: string) {
  const knownAliases = Object.hasOwn(aliases, term) ? aliases[term] : []
  return [term, ...knownAliases].some(value => contains(text, value))
}

function extractTerms(description: string) {
  const job = normalize(description)
  const terms = knownTerms.filter(term => term !== 'Go' ? matches(job, term) : /\b(?:Golang|Go programming|Go language)\b/i.test(description))
  let inSkillsList = false
  for (const line of description.split(/\r?\n/)) {
    const heading = line.match(/^\s*(?:[-•]\s*)?(?:required skills|technical skills|key skills|core skills|skills|tools|technologies|tech stack|requirements|qualifications)\s*(?:[:–-]\s*(.*))?$/i)
    const bulletItem = line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.+)$/)?.[1]
    const explicit = line.match(/\b(?:proficiency|experience|knowledge|familiarity)\s+(?:with|in|of)\s+(.+?)(?:[.!?](?=\s|$)|$)/i)?.[1]
    const list = heading?.[1] || explicit || (inSkillsList ? bulletItem : undefined)
    if (heading) inSkillsList = true
    else if (line.trim() && !bulletItem) inSkillsList = false
    if (!list) continue
    for (const item of list.split(/[,;|•]/)) {
      const term = item.trim().replace(/^and\s+/i, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/[.]$/, '')
      if (!normalize(term) || term.length > 48 || term.split(/\s+/).length > 5 || genericTerms.has(normalize(term)) || /\b(?:years?|degree|required|preferred)\b/i.test(term)) continue
      if (!terms.some(known => matches(normalize(term), known))) terms.push(term)
    }
  }
  return [...new Map(terms.map(term => [normalize(term), term])).values()].slice(0, 24)
}

export function prioritizeResumeSkills(skills: string, jobDescription: string) {
  const terms = extractTerms(jobDescription)
  if (!terms.length) return skills
  const entries = skills.split(',').map(skill => skill.trim()).filter(Boolean)
  const relevant = entries.filter(skill => terms.some(term => matches(normalize(skill), term)))
  return [...relevant, ...entries.filter(skill => !relevant.includes(skill))].join(', ')
}

function qualificationChecks(job: string, text: string) {
  const checks = []
  const degrees = [
    { label: 'Bachelor’s degree', expected: /\bbachelor/, evidence: /\b(?:bachelor\w*|b\s?tech|b\s?sc|b\s?a|b\s?com|b\s?eng)\b/ },
    { label: 'Master’s degree', expected: /\bmaster/, evidence: /\b(?:master\w*|m\s?tech|m\s?sc|m\s?ba|m\s?eng)\b/ },
    { label: 'Doctorate', expected: /\b(?:ph\s?d|doctorate)\b/, evidence: /\b(?:ph\s?d|doctorate)\b/ },
  ]
  const degreeOptions = degrees.filter(degree => degree.expected.test(job))
  if (degreeOptions.length) checks.push({ label: degreeOptions.map(degree => degree.label).join(' / '), passed: degreeOptions.some(degree => degree.evidence.test(text)) })
  const years = job.match(/\b(\d{1,2})(?:\s*–\s*\d{1,2})?\s+years?\b/)
  if (years) {
    const reported = [...text.matchAll(/\b(\d{1,2})(?: plus)?\s+years?\b/g)].map(match => Number(match[1]))
    checks.push({ label: `${years[1]}+ years explicitly stated`, passed: reported.some(value => value >= Number(years[1])) })
  }
  return checks
}

export function assessResumeReadiness(resume: Pick<ResumeDraft, 'candidateName' | 'contact' | 'sections'>) {
  const sections = visibleResumeSections(resume)
  const content = (type: string) => sections.filter(section => section.type === type).map(section => section.content).join('\n')
  const summary = content('summary')
  const experience = content('experience')
  const evidence = [experience, content('projects')].join('\n')
  const skills = content('skills')
  const contact = resume.contact ?? ''
  const words = (value: string) => value.match(/[\p{L}\p{N}]+/gu)?.length ?? 0
  const criteria = [
    { label: 'Candidate name', passed: /\p{L}{2,}/u.test(resume.candidateName ?? ''), weight: 5, guidance: 'Add your name to the resume header.' },
    { label: 'Email address', passed: /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(contact), weight: 8, guidance: 'Add a valid email address.' },
    { label: 'Phone number', passed: /(?:^|[|,;\s])\+?\(?(?:\d[\s().-]*){7,15}(?!\d)/.test(contact), weight: 7, guidance: 'Add a phone number recruiters can use.' },
    { label: 'Summary detail', passed: words(summary) >= 12, weight: 10, guidance: 'Summarize your role and relevant strengths in one or two sentences.' },
    { label: 'Experience or project details', passed: words(evidence) >= 25, weight: 20, guidance: 'Describe what you did in your roles or projects.' },
    { label: 'Experience dates or project time frame', passed: /\b(?:19|20)\d{2}\b/.test(evidence), weight: 10, guidance: 'Include dates for your roles or projects.' },
    { label: 'Measurable results', passed: /\d+(?:[.,]\d+)?\s*%|\b\d[\d,.]*\s+(?:users|customers|clients|requests|tickets|hours|minutes|projects|sales|downloads|transactions)\b/i.test(evidence), weight: 10, guidance: 'Include a verifiable result, such as time saved or users served.' },
    { label: 'Skills listed clearly', passed: new Set(skills.split(/[,;|\n•]+/).map(normalize).filter(Boolean)).size >= 3, weight: 20, guidance: 'List at least three distinct skills, separated by commas or line breaks.' },
    { label: 'Education or certifications', passed: words([content('education'), content('certifications')].join(' ')) >= 2, weight: 10, guidance: 'Add a qualification or certification you have earned.' },
  ]
  const checks = criteria.map(check => ({ ...check, points: check.passed ? check.weight : 0 }))
  return { readinessScore: checks.reduce((total, check) => total + check.points, 0), checks }
}

export function assessResume(resume: Pick<ResumeDraft, 'candidateName' | 'contact' | 'sections' | 'jobDescription'>): ResumeMatch {
  const sections = visibleResumeSections(resume)
  const text = normalize(sections.map(section => section.content).join(' '))
  const evidence = normalize(sections.filter(section => ['experience', 'projects'].includes(section.type)).map(section => section.content).join(' '))
  const jobDescription = resume.jobDescription ?? ''
  const terms = extractTerms(jobDescription)
  const matched = terms.filter(term => matches(text, term))
  const missing = terms.filter(term => !matched.includes(term))
  const readiness = assessResumeReadiness(resume)
  const { readinessScore } = readiness
  const checks = readiness.checks.map(({ label, passed }) => ({ label, passed }))
  const qualifications = qualificationChecks(jobDescription.toLowerCase().replace(/(\d)\+/g, '$1'), text)
  if (!terms.length && !qualifications.length) return { score: null, readinessScore, matched, missing, checks, breakdown: [] }

  const breakdown = [
    ...(terms.length ? [
      { label: 'Skills found', points: Math.round(50 * matched.length / terms.length), total: 50 },
      { label: 'Experience evidence', points: Math.round(30 * terms.filter(term => matches(evidence, term)).length / terms.length), total: 30 },
    ] : []),
    ...(qualifications.length ? [{ label: 'Qualifications', points: Math.round(10 * qualifications.filter(check => check.passed).length / qualifications.length), total: 10 }] : []),
    { label: 'Resume structure', points: Math.round(readinessScore / 10), total: 10 },
  ]
  const score = Math.round(100 * breakdown.reduce((sum, row) => sum + row.points, 0) / breakdown.reduce((sum, row) => sum + row.total, 0))
  return { score, readinessScore, matched, missing, checks: [...checks, ...qualifications], breakdown }
}
