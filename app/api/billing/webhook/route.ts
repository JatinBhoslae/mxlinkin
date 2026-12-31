import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { hasConfiguredStripeSecretKey, stripe } from "@/lib/stripe";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

// POST /api/billing/webhook - Stripe webhook handler
export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();

  if (!sig || !webhookSecret) {
    return NextResponse.json(
        { error: "Missing signature or webhook secret" },
        { status: 400 }
      );
  }
  if (!hasConfiguredStripeSecretKey(process.env.STRIPE_SECRET_KEY)) {
    return NextResponse.json({ error: "Billing is unavailable" }, { status: 503 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (error) {
    console.error("Webhook signature verification failed:", error);
    return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      );
  }

  try {
    switch (event.type) {
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          const currentPeriodEnd = new Date(
            (subscription as any).current_period_end * 1000
          );

          await prisma.subscription.update({
            where: { userId },
            data: {
              currentPeriodEnd,
              status:
                subscription.status === "active" ? "ACTIVE" : "CANCELED"
            }
          });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          await prisma.subscription.update({
            where: { userId },
            data: {
              status: "CANCELED"
            }
          });

          // Downgrade user to free tier
          await prisma.user.update({
            where: { id: userId },
            data: {
              premiumTier: "FREE"
            }
          });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as any;
        const customerId = invoice.customer as string;

        if (customerId && invoice.subscription) {
          const customer = await stripe.customers.retrieve(customerId);
          const userId = (customer as any).metadata?.userId;

          if (userId) {
            const subscriptionId = typeof invoice.subscription === 'string'
              ? invoice.subscription
              : invoice.subscription.id;
            
            const subscription = await stripe.subscriptions.retrieve(
              subscriptionId
            );

            const currentPeriodEnd = new Date(
              (subscription as any).current_period_end * 1000
            );

            await prisma.subscription.update({
              where: { userId },
              data: {
                status: "ACTIVE"
              }
            });
          }
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        if (customerId) {
          const customer = await stripe.customers.retrieve(customerId);
          const userId = (customer as any).metadata?.userId;

          if (userId) {
            await prisma.subscription.update({
              where: { userId },
              data: {
                status: "PAYMENT_FAILED"
              }
            });
          }
        }
        break;
      }

      case "invoice.payment_action_required": {
        const invoice = event.data.object as Stripe.Invoice;
        console.log("Payment action required for invoice:", invoice.id);
        // Notify user to update payment method
        break;
      }

      default:
        console.log("Unhandled event type:", event.type);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
