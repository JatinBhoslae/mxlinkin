import { NextRequest, NextResponse } from 'next/server'
import PDFDocument from 'pdfkit'
import { AnalyticsResult, computeAnalytics, requireSessionUserId } from '../utils'

async function toPdfBuffer(title: string, payload: AnalyticsResult) {
  const doc = new PDFDocument({ margin: 40 })
  const chunks: Buffer[] = []
  doc.on('data', chunk => chunks.push(chunk as Buffer))

  doc.fontSize(20).text(title, { underline: true })
  doc.moveDown()

  doc.fontSize(12).text(`Generated: ${new Date().toISOString()}`)
  doc.moveDown()

  doc.fontSize(14).text('Summary')
  doc.fontSize(12)
  doc.text(`Total: ${payload.total}`)
  if (typeof payload.change === 'number') doc.text(`Change: ${payload.change.toFixed(1)}%`)
  if (payload.secondaryTotal !== undefined) doc.text(`Secondary: ${payload.secondaryTotal}`)
  doc.moveDown()

  doc.fontSize(14).text('Top Items')
  doc.fontSize(12)
  payload.topItems.slice(0, 10).forEach(item => {
    doc.text(`• ${item.label}: ${item.value}`)
  })
  doc.moveDown()

  doc.fontSize(14).text('Time Series (Daily)')
  doc.fontSize(12)
  payload.series.forEach((point: { date: string; primary: number; secondary?: number }) => {
    doc.text(`${point.date}: ${point.primary}${point.secondary !== undefined ? ` / ${point.secondary}` : ''}`)
  })

  doc.end()
  await new Promise<void>(resolve => doc.on('end', resolve))
  return Buffer.concat(chunks)
}

function toCsv(payload: AnalyticsResult) {
  const header = ['date', 'primary', 'secondary']
  const rows = payload.series.map((p: { date: string; primary: number; secondary?: number }) =>
    [p.date, p.primary, p.secondary ?? ''].join(',')
  )
  return [header.join(','), ...rows].join('\n')
}

export async function GET(req: NextRequest) {
  try {
    const userId = await requireSessionUserId()
    const { searchParams } = new URL(req.url)
    const type = (searchParams.get('type') || 'profile') as 'profile' | 'content' | 'jobs' | 'sales'
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const format = (searchParams.get('format') || 'csv').toLowerCase()

    const data = await computeAnalytics(type, userId, from, to)

    if (format === 'pdf') {
      const buffer = await toPdfBuffer(`Analytics Export - ${type}`, data)
      return new NextResponse(buffer, { status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="analytics-${type}.pdf"`
        }
      })
    }

    const csv = toCsv(data)
    return new NextResponse(csv, { status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="analytics-${type}.csv"`
      }
    })
  } catch (error) {
    console.error('Analytics export error', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json(
        { error: message  },
        { status: message === 'Unauthorized' ? 401 : 500 })
  }
}
