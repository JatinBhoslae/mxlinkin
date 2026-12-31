import { NextResponse } from 'next/server'
import { resumeTemplates } from '@/lib/resume-builder'

export async function GET() {
  return NextResponse.json(resumeTemplates)
}
