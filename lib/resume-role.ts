const sectionHeading = /^(?:professional summary|career summary|summary|profile|objective|work experience|professional experience|employment history|experience|education|qualifications|technical skills|core skills|skills|projects|certifications|awards|languages)\s*:?$/i
const summaryHeading = /^(?:professional summary|career summary|summary|profile|objective)\s*:?$/i
const experienceHeading = /^(?:work experience|professional experience|employment history|experience)\s*:?$/i
const occupation = /\b(?:developer|engineer|designer|analyst|architect|manager|consultant|specialist|coordinator|administrator|technician|officer|executive|assistant|associate|director|supervisor|lead|recruiter|accountant|auditor|teacher|professor|instructor|nurse|physician|pharmacist|dentist|therapist|scientist|researcher|writer|editor|copywriter|journalist|photographer|chef|counsell?or|intern|founder|freelancer|product owner|scrum master|business partner|cto|ceo|cfo|sre)\b/i

function readRoleLine(line: string) {
  const candidate = line.replace(/^(?:target role|job title|professional title|headline|role)\s*:\s*/i, '')
  if (/^[-+•*]\s|^(?:i\b|we\b|seeking\b|looking\b|responsible\b|worked\b|working\b|implemented\b|managed\b|developed\b)|@|https?:\/\//i.test(candidate)) return ''

  for (const part of candidate.split(/\s+at\s+|\s+[-–—]\s+|\s*[|•]\s*/i)) {
    const role = part.replace(/^(?:(?:a|an|experienced|dedicated|motivated|skilled)\s+)+/i, '')
      .split(/\s+(?:with|focused on|speciali[sz]ing in|who|currently working)\s+/i)[0]
      .replace(/\s*[,(]?\s*(?:[A-Z]{3,9}\s+)?(?:19|20)\d{2}\b.*$/i, '').trim()
    if (role.length >= 3 && role.length <= 100 && role.split(/\s+/).length <= 10 && !/[.!?]$/.test(role) && occupation.test(role)) return role
  }
  return ''
}

export function detectResumeRole(text: string): string | undefined {
  const lines = text.split(/\r\n?|\n/).map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const firstSection = lines.findIndex(line => sectionHeading.test(line))
  const header = lines.slice(0, firstSection === -1 ? 10 : Math.min(firstSection, 10))

  const sectionLines = (heading: RegExp, limit: number) => {
    const start = lines.findIndex(line => heading.test(line))
    if (start === -1) return []
    const remaining = lines.slice(start + 1, start + 1 + limit)
    const end = remaining.findIndex(line => sectionHeading.test(line))
    return end === -1 ? remaining : remaining.slice(0, end)
  }

  for (const line of [...header, ...sectionLines(summaryHeading, 3), ...sectionLines(experienceHeading, 10)]) {
    const role = readRoleLine(line)
    if (role) return role
  }
  return undefined
}
