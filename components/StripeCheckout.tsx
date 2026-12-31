"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

interface CheckoutProps {
  tier: string;
  price?: number;
  billingPeriod: "monthly" | "annual";
  onSuccess?: () => void;
}

function CheckoutForm({ tier, price, billingPeriod, onSuccess }: CheckoutProps) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardComplete, setCardComplete] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || !cardComplete) return;

    setLoading(true);
    setError(null);

    try {
      // Create subscription
      const response = await fetch("/api/billing/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier, billingPeriod }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      // Confirm payment intent if needed
      if (data.subscription.clientSecret) {
        const paymentResult = await stripe.confirmCardPayment(
          data.subscription.clientSecret,
          {
            payment_method: {
              card: elements.getElement(CardElement)!,
              billing_details: {},
            },
          }
        );

        if (paymentResult.error) {
          throw new Error(paymentResult.error.message);
        }
      }

      // Success
      if (onSuccess) onSuccess();
      router.push("/premium/success");
    } catch (err: any) {
      setError(err.message || "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <CardElement
          onChange={(e) => setCardComplete(e.complete)}
          options={{
            style: {
              base: {
                fontSize: "16px",
                color: "#424770",
                "::placeholder": {
                  color: "#aab7c4",
                },
              },
              invalid: {
                color: "#fa755a",
              },
            },
          }}
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || loading || !cardComplete}
        className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {loading ? "Processing..." : `Subscribe Now`}
      </button>

      <p className="text-xs text-gray-500 text-center">
        Your card information is secure and will be processed by Stripe.
      </p>
    </form>
  );
}

export default function CheckoutPage({
  tier,
  price = 0,
  billingPeriod = "monthly",
}: CheckoutProps) {
  const displayPrice =
    billingPeriod === "annual" ? (price / 12).toFixed(2) : price.toFixed(2);
  const billingText = billingPeriod === "annual" ? " billed annually" : "/month";

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{tier}</h1>
        <div className="mb-6">
          <span className="text-4xl font-bold text-gray-900">
            ${displayPrice}
          </span>
          <span className="text-gray-600 ml-1">{billingText}</span>
        </div>

        <div className="border-t border-b border-gray-200 py-4 mb-6">
          <p className="text-sm text-gray-600 mb-4">
            {billingPeriod === "annual"
              ? `Billed $${price.toFixed(2)} annually`
              : `Billed monthly`}
          </p>
          <p className="text-sm text-gray-500">30-day money-back guarantee</p>
        </div>

        <Elements stripe={stripePromise}>
          <CheckoutForm tier={tier} price={price} billingPeriod={billingPeriod} />
        </Elements>
      </div>
    </div>
  );
}
