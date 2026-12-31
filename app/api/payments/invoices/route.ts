import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getInvoices, getUpcomingInvoice } from '@/lib/stripe'
import { prisma } from '@/lib/db'

/**
 * GET /api/payments/invoices - Get invoice history
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const upcoming = searchParams.get('upcoming') === 'true'

    const subscription = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
      select: { stripeCustomerId: true }
    })

    if (!subscription?.stripeCustomerId) {
      return NextResponse.json(
        { error: 'No billing account found' },
        { status: 404 }
      )
    }

    // Get upcoming invoice if requested
    if (upcoming) {
      const upcomingInvoice = await getUpcomingInvoice(subscription.stripeCustomerId)
      
      if (!upcomingInvoice) {
        return NextResponse.json({ upcoming: null, invoices: [] })
      }

      return NextResponse.json({
        upcoming: {
          id: upcomingInvoice.id,
          amountDue: upcomingInvoice.amount_due,
          amountPaid: upcomingInvoice.amount_paid,
          currency: upcomingInvoice.currency,
          periodStart: new Date(upcomingInvoice.period_start * 1000),
          periodEnd: new Date(upcomingInvoice.period_end * 1000),
          subtotal: upcomingInvoice.subtotal,
          tax: 0,
          total: upcomingInvoice.total
        },
        invoices: []
      })
    }

    // Get invoice history
    const invoices = await getInvoices(subscription.stripeCustomerId, limit)

    return NextResponse.json({
      upcoming: null,
      invoices: invoices.data.map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        status: invoice.status,
        amountDue: invoice.amount_due,
        amountPaid: invoice.amount_paid,
        currency: invoice.currency,
        created: new Date(invoice.created * 1000),
        periodStart: new Date(invoice.period_start * 1000),
        periodEnd: new Date(invoice.period_end * 1000),
        hostedInvoiceUrl: invoice.hosted_invoice_url,
        invoicePdf: invoice.invoice_pdf,
        subtotal: invoice.subtotal,
        tax: 0,
        total: invoice.total
      })),
      hasMore: invoices.has_more
    })
  } catch (error) {
    console.error('Get invoices failed:', error)
    return NextResponse.json(
        { error: 'Failed to retrieve invoices' },
        { status: 500 }
    )
  }
}
