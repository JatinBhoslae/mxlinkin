import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { hasConfiguredStripeSecretKey, stripe } from "@/lib/stripe";

// Pricing configuration
const PRICING = {
  PREMIUM: {
    monthlyPriceId: process.env.STRIPE_PREMIUM_MONTHLY_ID || "price_premium_monthly",
    annualPriceId: process.env.STRIPE_PREMIUM_ANNUAL_ID || "price_premium_annual",
    monthlyPrice: 2999, // $29.99
    annualPrice: 29999, // $299.99
  },
  BUSINESS: {
    monthlyPriceId: process.env.STRIPE_BUSINESS_MONTHLY_ID || "price_business_monthly",
    annualPriceId: process.env.STRIPE_BUSINESS_ANNUAL_ID || "price_business_annual",
    monthlyPrice: 5999, // $59.99
    annualPrice: 59999, // $599.99
  },
  SALES_NAVIGATOR: {
    monthlyPriceId: process.env.STRIPE_SALES_NAV_MONTHLY_ID || "price_sales_nav_monthly",
    annualPriceId: process.env.STRIPE_SALES_NAV_ANNUAL_ID || "price_sales_nav_annual",
    monthlyPrice: 9999, // $99.99
    annualPrice: 99999, // $999.99
  },
  RECRUITER_LITE: {
    monthlyPriceId: process.env.STRIPE_RECRUITER_MONTHLY_ID || "price_recruiter_monthly",
    annualPriceId: process.env.STRIPE_RECRUITER_ANNUAL_ID || "price_recruiter_annual",
    monthlyPrice: 11999, // $119.99
    annualPrice: 119999, // $1199.99
  }
};

// POST /api/billing/create-subscription - Create a Stripe subscription
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    if (!hasConfiguredStripeSecretKey(process.env.STRIPE_SECRET_KEY)) {
      return NextResponse.json({ error: "Billing is unavailable" }, { status: 503 });
    }

    const body = await req.json();
    const { tier, billingPeriod } = body; // tier: 'PREMIUM', 'BUSINESS', etc. | billingPeriod: 'monthly' or 'annual'

    if (!tier || !billingPeriod) {
      return NextResponse.json(
        { error: "Missing tier or billing period" },
        { status: 400 }
      );
    }

    const pricing = PRICING[tier as keyof typeof PRICING];
    if (!pricing) {
      return NextResponse.json(
        { error: "Invalid tier" },
        { status: 400 });
    }

    const priceId =
      billingPeriod === "annual" ? pricing.annualPriceId : pricing.monthlyPriceId;

    // Get or create Stripe customer
    let stripeCustomerId: string;
    const existingSubscription = await prisma.subscription.findFirst({
      where: { userId: session.user.id }
    });

    if (existingSubscription?.stripeCustomerId) {
      stripeCustomerId = existingSubscription.stripeCustomerId;
    } else {
      const customer = await stripe.customers.create({
        email: session.user.email,
        metadata: {
          userId: session.user.id,
          userName: session.user.name || "Unknown"
        }
      });
      stripeCustomerId = customer.id;
    }

    // Create subscription
    const subscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      expand: ["latest_invoice.payment_intent"],
      metadata: {
        userId: session.user.id,
        tier,
        billingPeriod
      }
    });

    // Save to database
    const currentPeriodStart = new Date((subscription as any).current_period_start * 1000);
    const currentPeriodEnd = new Date((subscription as any).current_period_end * 1000);

    await prisma.subscription.upsert({
      where: { userId: session.user.id },
      update: {
        tier: tier as any,
        stripeSubscriptionId: subscription.id,
        stripeCustomerId,
        stripePriceId: priceId,
        currentPeriodStart,
        currentPeriodEnd,
        status: "ACTIVE"
      },
      create: {
        userId: session.user.id,
        tier: tier as any,
        stripeSubscriptionId: subscription.id,
        stripeCustomerId,
        stripePriceId: priceId,
        currentPeriodStart,
        currentPeriodEnd,
        status: "ACTIVE"
      }
    });

    // Update user tier
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        premiumTier: tier as any
      }
    });

    return NextResponse.json({
      success: true,
      subscription: {
        id: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent
          ?.client_secret
      }
    });
  } catch (error) {
    console.error("Error creating subscription:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
