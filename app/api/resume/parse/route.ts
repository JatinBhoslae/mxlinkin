import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import { inferMimeType, parseResume, ResumeScanError } from '@/lib/resume-parser'
import { maxResumeFileBytes } from '@/lib/resume-builder'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file')

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'A resume file is required' },
        { status: 400 })
    }

    if (file.size > maxResumeFileBytes) {
      return NextResponse.json(
        { error: 'File too large. Please upload a file under 7MB.' },
        { status: 413 })
    }

    const mimeType = inferMimeType(file.name, file.type)

    if (!mimeType.includes('pdf') && !mimeType.includes('word') && !file.name.toLowerCase().endsWith('.docx')) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a PDF or DOCX resume.' },
        { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const parsed = await parseResume(buffer, file.name, mimeType)
    if (!/\p{L}/u.test(parsed.text)) {
      return NextResponse.json({ error: 'No readable text found. Try a clearer scan or an editable PDF or DOCX.' }, { status: 422 })
    }

    return NextResponse.json({
      text: parsed.text,
      summary: parsed.summary,
      meta: {
        name: file.name,
        size: file.size,
        type: mimeType,
        usedOcr: parsed.usedOcr,
      }
    })
  } catch (error) {
    if (error instanceof ResumeScanError) return NextResponse.json({ error: error.message }, { status: 422 })
    console.error('Resume parsing failed:', error)
    return NextResponse.json(
        { error: 'Failed to parse resume. Please try a different PDF or DOCX file.' },
        { status: 500 })
  }
}
