import mammoth from 'mammoth'
import { recognizeResumeImages } from './resume-ocr'
import { detectResumeRole } from './resume-role'

const PDF_MIME = 'application/pdf'
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const MAX_SCAN_PAGES = 10
const MAX_SCAN_IMAGE_BYTES = 7 * 1024 * 1024

export class ResumeScanError extends Error {}

export type ResumeSummary = {
  name?: string
  email?: string
  phone?: string
  headline?: string
  location?: string
  links: string[]
  skills: string[]
}

export type ResumeParseResult = {
  text: string
  summary: ResumeSummary
  usedOcr: boolean
}

export function inferMimeType(fileName: string, provided?: string | null): string {
  if (provided && provided !== 'application/octet-stream') return provided
  const lowered = fileName.toLowerCase()
  if (lowered.endsWith('.pdf')) return PDF_MIME
  if (lowered.endsWith('.docx')) return DOCX_MIME
  return 'application/octet-stream'
}

export async function parseResume(buffer: Buffer, fileName: string, mimeType: string): Promise<ResumeParseResult> {
  const effectiveMime = inferMimeType(fileName, mimeType)
  const isPdf = effectiveMime.includes('pdf')
  const isDocx = effectiveMime.includes('word') || fileName.toLowerCase().endsWith('.docx')

  if (!isPdf && !isDocx) {
    throw new Error('Only PDF and DOCX resumes are supported')
  }

  let rawText = ''
  let usedOcr = false

  if (isPdf) {
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: buffer })
    try {
      const result = await parser.getText()
      const scanPages = result.pages.filter(page => letterCount(page.text) < 20).map(page => page.num)
      if (scanPages.length > MAX_SCAN_PAGES) throw new ResumeScanError(`Upload up to ${MAX_SCAN_PAGES} scanned pages at a time.`)

      const recognizedByPage = new Map<number, string>()
      if (scanPages.length) {
        const info = await parser.getInfo({ partial: scanPages, parsePageInfo: true })
        const images = async function* () {
          for (const pageNumber of scanPages) {
            const size = info.pages.find(page => page.pageNumber === pageNumber)
            if (!size || !Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
              throw new ResumeScanError('The scan contains an unreadable page. Try exporting a new PDF.')
            }
            const desiredWidth = Math.max(1, Math.floor(Math.min(1850, 2500 * size.width / size.height)))
            const rendered = await parser.getScreenshot({ partial: [pageNumber], desiredWidth, imageDataUrl: false })
            yield rendered.pages[0].data
          }
        }
        const recognized = await recognizeResumeImages(images())
        scanPages.forEach((pageNumber, index) => recognizedByPage.set(pageNumber, recognized[index]))
      }

      rawText = result.pages.map(page => {
        const scanned = recognizedByPage.get(page.num)
        if (!scanned || letterCount(scanned) <= letterCount(page.text)) return page.text
        usedOcr = true
        return scanned
      }).join('\n\n')
    } finally {
      await parser.destroy()
    }
  } else {
    const result = await mammoth.extractRawText({ buffer })
    rawText = result.value ?? ''
    if (letterCount(rawText) < 20) {
      const readImages: Array<() => Promise<Buffer>> = []
      await mammoth.convertToHtml({ buffer }, {
        convertImage: mammoth.images.imgElement(async image => {
          if (/^image\/(?:png|jpeg|bmp|tiff)$/i.test(image.contentType)) readImages.push(() => image.readAsBuffer())
          return { src: '' }
        }),
      })
      if (readImages.length > MAX_SCAN_PAGES) throw new ResumeScanError(`Upload up to ${MAX_SCAN_PAGES} scanned images at a time.`)
      const images = async function* () {
        for (const readImage of readImages) {
          const image = await readImage()
          if (image.length > MAX_SCAN_IMAGE_BYTES) throw new ResumeScanError('A scan image is too large. Upload a smaller image inside the DOCX.')
          yield image
        }
      }
      const scanned = (await recognizeResumeImages(images())).join('\n\n')
      if (letterCount(scanned) > letterCount(rawText)) {
        rawText = [rawText.trim(), scanned].filter(Boolean).join('\n\n')
        usedOcr = true
      }
    }
  }

  const normalized = normalizeText(rawText)
  return {
    text: normalized,
    summary: extractSummary(normalized),
    usedOcr,
  }
}

function letterCount(text: string) {
  return text.match(/\p{L}/gu)?.length ?? 0
}

function normalizeText(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function extractSummary(text: string): ResumeSummary {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
  const email = findEmail(text)
  const phone = findPhone(text)
  const links = Array.from(new Set(findLinks(text)))
  const name = findLikelyName(lines, email)
  const skills = findSkills(lines)
  const headline = detectResumeRole(text)
  const location = findLocation(lines)

  return {
    name,
    email,
    phone,
    headline,
    location,
    links,
    skills,
  }
}

function findEmail(text: string): string | undefined {
  const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
  return match?.[0]
}

function findPhone(text: string): string | undefined {
  const clean = text.replace(/[^0-9+]/g, ' ')
  const match = clean.match(/(\+?\d[\d\s]{8,}\d)/)
  return match?.[0]?.replace(/\s+/g, ' ').trim()
}

function findLinks(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)]+/gi) || []
  return matches.filter((url) => url.length < 200)
}

function findLikelyName(lines: string[], email?: string): string | undefined {
  const emailUser = email?.split('@')?.[0]?.replace(/[._-]/g, ' ')
  for (const line of lines.slice(0, 6)) {
    if (line.length > 60) continue
    if (/mxlinkin\.com|github\.com|portfolio|resume|curriculum vitae/i.test(line)) continue
    if (emailUser && line.toLowerCase().includes(emailUser.toLowerCase())) {
      return titleCase(line)
    }
    if (!/[0-9@]/.test(line)) {
      const words = line.split(' ')
      if (words.length >= 2 && words.every((w) => /^[a-zA-Z'-]+$/.test(w))) {
        return titleCase(line)
      }
    }
  }
  return undefined
}

function findSkills(lines: string[]): string[] {
  const skillSectionIndex = lines.findIndex((line) => /\bskills?\b/i.test(line))
  const potentialLines = skillSectionIndex >= 0 ? lines.slice(skillSectionIndex + 1, skillSectionIndex + 8) : lines
  const tokens: string[] = []

  for (const line of potentialLines) {
    if (/experience|education|projects|certifications|summary/i.test(line) && skillSectionIndex >= 0) {
      break
    }
    line
      .split(/[,•\-\u2022]/)
      .map((part) => part.trim())
      .filter((part) => part.length > 1 && part.length < 40)
      .forEach((part) => tokens.push(part))
  }

  const unique = Array.from(new Set(tokens.map(titleCase))).filter(Boolean)
  return unique.slice(0, 20)
}

function findLocation(lines: string[]): string | undefined {
  for (const line of lines.slice(0, 12)) {
    if (/(remote|hybrid)/i.test(line)) return titleCase(line)
    if (/\b[A-Za-z]+,\s*[A-Za-z]+/.test(line)) return titleCase(line)
  }
  return undefined
}

function titleCase(value: string): string {
  return value
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
