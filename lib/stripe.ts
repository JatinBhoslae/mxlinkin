import Stripe from 'stripe'

/**
 * Stripe Server-Side Client
 * Handles payment processing, subscriptions, and billing
 */

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('⚠️  STRIPE_SECRET_KEY not configured')
}

const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim()

export const stripe = new Stripe(
  secretKey || 'sk_test_placeholder_key_for_startup_only',
  {
    apiVersion: '2025-12-15.clover',
    typescript: true,
  }
)

/**
 * Premium Tier Pricing Configuration
 */
export const STRIPE_PLANS = {
  PREMIUM: {
    name: 'Premium',
    price: 29.99,
    priceId: (
      process.env.STRIPE_PREMIUM_PRICE_ID ||
      process.env.STRIPE_PRICE_PREMIUM ||
      'price_premium'
    ).trim(),
    features: [
      'Unlimited searches',
      'See who viewed your profile',
      'Advanced analytics',
      'Priority support',
      'InMail messages (5/month)',
    ],
  },
  BUSINESS: {
    name: 'Business',
    price: 59.99,
    priceId: (
      process.env.STRIPE_BUSINESS_PRICE_ID ||
      process.env.STRIPE_PRICE_BUSINESS ||
      'price_business'
    ).trim(),
    features: [
      'Everything in Premium',
      'Unlimited InMail messages',
      'Advanced search filters',
      'Sales Navigator access',
      'Team collaboration tools',
      'CRM integration',
    ],
  },
  SALES_NAVIGATOR: {
    name: 'Sales Navigator',
    price: 99.99,
    priceId: (
      process.env.STRIPE_SALES_NAV_PRICE_ID ||
      process.env.STRIPE_SALES_PRICE_ID ||
      process.env.STRIPE_SALES_NAVIGATOR_PRICE_ID ||
      process.env.STRIPE_PRICE_SALES ||
      'price_sales'
    ).trim(),
    features: [
      'Everything in Business',
      'Advanced lead search',
      'Lead recommendations',
      'Account insights',
      'Sales signals',
      'TeamLink network access',
    ],
  },
  RECRUITER_LITE: {
    name: 'Recruiter Lite',
    price: 119.99,
    priceId: (
      process.env.STRIPE_RECRUITER_PRICE_ID ||
      process.env.STRIPE_RECRUITER_LITE_PRICE_ID ||
      process.env.STRIPE_PRICE_RECRUITER ||
      'price_recruiter'
    ).trim(),
    features: [
      'Advanced candidate search',
      'InMail messages (30/month)',
      'Applicant tracking',
      'Job posting tools',
      'Candidate recommendations',
      'Interview scheduling',
    ],
  },
} as const

export type StripePlan = keyof typeof STRIPE_PLANS

const DEFAULT_PRICE_IDS: Record<StripePlan, string> = {
  PREMIUM: 'price_premium',
  BUSINESS: 'price_business',
  SALES_NAVIGATOR: 'price_sales',
  RECRUITER_LITE: 'price_recruiter',
}

export class StripeConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StripeConfigurationError'
    Object.setPrototypeOf(this, StripeConfigurationError.prototype)
  }
}

export function hasConfiguredStripeSecretKey(secretKey: string | undefined): boolean {
  if (!secretKey) return false
  const trimmed = secretKey.trim()
  if (trimmed.includes('placeholder') || trimmed.includes('your-stripe-secret-key')) return false
  return /^(sk|rk)_(test|live)_[A-Za-z0-9_]{14,}$/.test(trimmed)
}

export function hasConfiguredPriceId(plan: StripePlan): boolean {
  const configuredPriceId = STRIPE_PLANS[plan]?.priceId?.trim()
  if (!configuredPriceId?.startsWith('price_')) return false
  return configuredPriceId !== DEFAULT_PRICE_IDS[plan] && !configuredPriceId.includes('your-')
}

function matchesMonthlyPlan(price: Stripe.Price, plan: StripePlan): boolean {
  const config = STRIPE_PLANS[plan]
  const product = price.product
  return typeof product !== 'string' &&
    !product.deleted &&
    product.name === `mxlinkin ${config.name} (monthly)` &&
    price.currency === 'usd' &&
    price.unit_amount === Math.round(config.price * 100) &&
    price.recurring?.interval === 'month' &&
    price.recurring.interval_count === 1
}

async function resolvePlanPriceId(plan: StripePlan): Promise<string> {
  if (hasConfiguredPriceId(plan)) return STRIPE_PLANS[plan].priceId

  const prices = stripe.prices.list({
    active: true,
    currency: 'usd',
    type: 'recurring',
    expand: ['data.product'],
    limit: 100,
  })
  for await (const price of prices) {
    if (matchesMonthlyPlan(price, plan)) return price.id
  }
  throw new StripeConfigurationError(
    `Payments are temporarily unavailable. No matching monthly Stripe price for plan ${plan}.`
  )
}

/**
 * Create a checkout session for subscription
 */
export async function createCheckoutSession(
  userId: string,
  plan: StripePlan,
  successUrl: string,
  cancelUrl: string,
  customerEmail?: string | null,
  stripeCustomerId?: string | null
): Promise<Stripe.Checkout.Session> {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!hasConfiguredStripeSecretKey(secretKey)) {
    throw new StripeConfigurationError(
      'Payments are temporarily unavailable. STRIPE_SECRET_KEY is not configured for this environment.'
    )
  }

  const priceId = await resolvePlanPriceId(plan)

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: userId,
    metadata: {
      userId,
      plan,
    },
    subscription_data: {
      metadata: {
        userId,
        plan,
      },
    },
  }

  if (stripeCustomerId && stripeCustomerId.startsWith('cus_')) {
    sessionParams.customer = stripeCustomerId
  } else if (customerEmail && customerEmail.includes('@')) {
    sessionParams.customer_email = customerEmail
  }

  return await stripe.checkout.sessions.create(sessionParams)
}

/**
 * Create a billing portal session
 */
export async function createBillingPortalSession(
  customerId: string,
  returnUrl: string
): Promise<Stripe.BillingPortal.Session> {
  return await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  })
}

/**
 * Create or retrieve a Stripe customer
 */
export async function createOrRetrieveCustomer(
  email: string,
  userId: string,
  name?: string
): Promise<Stripe.Customer> {
  // Check if customer already exists
  const existingCustomers = await stripe.customers.list({
    email,
    limit: 1,
  })

  if (existingCustomers.data.length > 0) {
    return existingCustomers.data[0]
  }

  // Create new customer
  return await stripe.customers.create({
    email,
    name: name || undefined,
    metadata: {
      userId,
    },
  })
}

/**
 * Get subscription details
 */
export async function getSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription | null> {
  try {
    return await stripe.subscriptions.retrieve(subscriptionId)
  } catch (error) {
    console.error('Failed to retrieve subscription:', error)
    return null
  }
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(
  subscriptionId: string,
  immediately: boolean = false
): Promise<Stripe.Subscription> {
  if (immediately) {
    return await stripe.subscriptions.cancel(subscriptionId)
  } else {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    })
  }
}

/**
 * Resume subscription
 */
export async function resumeSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription> {
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false,
  })
}

/**
 * Update subscription plan
 */
export async function updateSubscription(
  subscriptionId: string,
  newPlan: StripePlan
): Promise<Stripe.Subscription> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId)
  const priceId = await resolvePlanPriceId(newPlan)

  return await stripe.subscriptions.update(subscriptionId, {
    items: [
      {
        id: subscription.items.data[0].id,
        price: priceId,
      },
    ],
    proration_behavior: 'create_prorations',
  })
}

/**
 * Get customer's payment methods
 */
export async function getPaymentMethods(
  customerId: string
): Promise<Stripe.PaymentMethod[]> {
  const paymentMethods = await stripe.paymentMethods.list({
    customer: customerId,
    type: 'card',
  })

  return paymentMethods.data
}

/**
 * Get upcoming invoice
 * Note: Temporarily disabled due to API changes
 */
export async function getUpcomingInvoice(
  customerId: string
): Promise<Stripe.Invoice | null> {
  try {
    return await stripe.invoices.createPreview({ customer: customerId })
  } catch (error) {
    // No upcoming invoice exists for this customer
    return null
  }
}

/**
 * Get invoice history
 */
export async function getInvoices(
  customerId: string,
  limit: number = 10
): Promise<Stripe.ApiList<Stripe.Invoice>> {
  return await stripe.invoices.list({
    customer: customerId,
    limit,
  })
}

/**
 * Create a one-time payment intent
 */
export async function createPaymentIntent(
  amount: number,
  currency: string = 'usd',
  customerId?: string
): Promise<Stripe.PaymentIntent> {
  return await stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert to cents
    currency,
    customer: customerId,
    automatic_payment_methods: {
      enabled: true,
    },
  })
}

/**
 * Verify webhook signature
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  secret: string
): Stripe.Event {
  return stripe.webhooks.constructEvent(payload, signature, secret)
}

/**
 * Get plan details by price ID
 */
export function getPlanByPriceId(priceId: string): { plan: StripePlan; config: typeof STRIPE_PLANS[StripePlan] } | null {
  for (const [plan, config] of Object.entries(STRIPE_PLANS)) {
    if (config.priceId === priceId) {
      return { plan: plan as StripePlan, config }
    }
  }
  return null
}

export async function resolvePlanByPriceId(priceId: string): Promise<StripePlan | null> {
  const configured = getPlanByPriceId(priceId)
  if (configured) return configured.plan

  const price = await stripe.prices.retrieve(priceId, { expand: ['product'] })
  const plans = Object.keys(STRIPE_PLANS) as StripePlan[]
  return plans.find(plan => matchesMonthlyPlan(price, plan)) ?? null
}
