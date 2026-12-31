import { existsSync } from 'node:fs'
import { join } from 'node:path'
import PDFDocument from 'pdfkit'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { originalResumeTemplateId, visibleResumeSections, type ResumeDraft } from '@/lib/resume-builder'
import { resumeContactParts, resumeDocumentSections, resumeSectionBlocks, resumeTemplateDesign } from '@/lib/resume-layout'
import { originalResumeResponse } from '../../../../_original'
import { getResume, getResumeOriginal } from '../../../../_runtime'

function drawResumeHeader(
  doc: PDFKit.PDFDocument,
  name: string,
  contact: string,
  design: ReturnType<typeof resumeTemplateDesign>,
  nameFont: string,
  bodyFont: string,
) {
  const left = doc.page.margins.left
  const width = doc.page.width - left - doc.page.margins.right
  const { variant } = design
  if (variant === 'modern' || variant === 'portfolio') {
    const top = doc.y
    const padding = variant === 'modern' ? 18 : 14
    const nameSize = variant === 'modern' ? 28 : 27
    const textWidth = width - 2 * padding
    const nameHeight = doc.font(nameFont).fontSize(nameSize).heightOfString(name, { width: textWidth })
    const contactHeight = contact ? doc.font(bodyFont).fontSize(9).heightOfString(contact, { width: textWidth }) + 5 : 0
    const height = padding * 2 + nameHeight + contactHeight
    doc.rect(left, top, width, height).fill(design.headerBackground)
    if (variant === 'modern') doc.rect(left, top + height - 3, width, 3).fill(design.ruleColor)
    else doc.rect(left, top, 3, height).fill(design.ruleColor)
    doc.fillColor(design.nameColor).font(nameFont).fontSize(nameSize).text(name, left + padding, top + padding, { width: textWidth })
    if (contact) {
      doc.fillColor(design.contactColor).font(bodyFont).fontSize(9)
        .text(contact, left + padding, top + padding + nameHeight + 5, { width: textWidth })
    }
    doc.x = left
    doc.y = top + height + 18
    return
  }

  const minimal = variant === 'minimal'
  const executive = variant === 'executive'
  const align = variant === 'professional' ? 'center' : 'left'
  if (executive) {
    doc.rect(left, doc.y, width, 2).fill(design.ruleColor)
    doc.y += 12
  }
  doc.fillColor(design.nameColor).font(nameFont).fontSize(minimal ? 25 : 31).text(name, { align })
  if (contact) doc.moveDown(0.3).fillColor(design.contactColor).font(bodyFont).fontSize(9).text(contact, { align })
  const ruleY = doc.y + (minimal ? 5 : 10)
  doc.rect(left, ruleY, width, executive ? 1.6 : 0.6).fill(design.ruleColor)
  doc.y = ruleY + (minimal ? 10 : 15)
}

function toPdf(resume: ResumeDraft) {
  const design = resumeTemplateDesign(resume.templateId)
  const { variant } = design
  const sections = resumeDocumentSections(resume, resume.templateId)
  const text = [resume.candidateName, resume.title, resume.contact, ...sections.flatMap(section => [section.title, section.content])].join(' ')
  const hindi = /[\u0900-\u097f]/u.test(text)
  const fontFile = hindi ? [
    ...(process.env.SystemRoot ? [join(process.env.SystemRoot, 'Fonts', 'Nirmala.ttf')] : []),
    '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf',
  ].find(filename => existsSync(filename)) : undefined
  const bodyFont = fontFile ?? 'Helvetica'
  const headingFont = fontFile ?? 'Helvetica-Bold'
  const serifName = variant === 'professional' || variant === 'executive'
  const compact = variant === 'minimal'
  const nameFont = fontFile ?? (serifName ? 'Times-Bold' : 'Helvetica-Bold')
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: resume.title ?? 'Resume' } })
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = []
    doc.on('data', chunk => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const contact = resumeContactParts(resume.contact).join(' | ')
    drawResumeHeader(doc, resume.candidateName || resume.title || 'Resume', contact, design, nameFont, bodyFont)
    for (const section of sections) {
      if (doc.y + 42 > doc.page.height - doc.page.margins.bottom) doc.addPage()
      doc.font(headingFont).fontSize(serifName ? 10.5 : 12)
      if (variant === 'modern') {
        const left = doc.page.margins.left
        const width = doc.page.width - left - doc.page.margins.right - 9
        doc.rect(left, doc.y, 2, doc.heightOfString(section.title, { width })).fill(design.ruleColor)
        doc.fillColor(design.sectionColor).text(section.title, left + 9, doc.y, { width })
        doc.x = left
      } else {
        doc.fillColor(design.sectionColor).text(serifName ? section.title.toUpperCase() : section.title, { characterSpacing: serifName ? 0.9 : 0 })
        if (variant === 'executive') {
          const left = doc.page.margins.left
          doc.rect(left, doc.y + 1, doc.page.width - left - doc.page.margins.right, 0.6).fill(design.ruleColor)
          doc.y += 4
        }
      }
      doc.moveDown(0.35)
      for (const block of resumeSectionBlocks(section, resume.source)) {
        doc.fillColor(block.kind === 'date' ? '#475569' : '#1E293B')
          .font(block.kind === 'entry' ? headingFont : bodyFont).fontSize(block.kind === 'date' || compact ? 9 : 10)
        if (block.kind === 'bullets') {
          doc.list(block.items, { lineGap: 2, bulletRadius: 1.5, textIndent: 12, bulletIndent: 3 })
        } else {
          doc.text(block.text, { lineGap: 2 })
        }
        doc.moveDown(compact ? 0.15 : 0.3)
      }
      doc.moveDown(variant === 'modern' ? 1.1 : compact ? 0.45 : 0.8)
    }
    doc.end()
  })
}

export async function GET(_request: Request, { params }: { params: Promise<{ resumeId: string }> }) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeId } = await params
  const resume = await getResume(userId, resumeId)
  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
  if (resume.templateId === originalResumeTemplateId && resume.source === 'upload') {
    const original = await getResumeOriginal(userId, resumeId)
    return original ? originalResumeResponse(original) : NextResponse.json({ error: 'Original file not found' }, { status: 404 })
  }
  if (!visibleResumeSections(resume).length) return NextResponse.json({ error: 'Add resume content before downloading.' }, { status: 422 })

  const filename = (resume.title ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'resume'
  const pdf = await toPdf(resume)
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}.pdf"`, 'Cache-Control': 'private, no-store',
    },
  })
}
