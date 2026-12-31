"use client";

import { useEffect, useState } from "react";
import { usePremium } from "@/contexts/PremiumContext";
import { getTierDisplayName, getTierPrice } from "@/lib/premium";
import { PremiumBadge } from "@/components/PremiumGate";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";

interface SubscriptionData {
  id: string,
  tier: string,
  status: string,
  currentPeriodStart: string,
  currentPeriodEnd: string,
  cancelAtPeriodEnd: boolean;
  stripeCustomerId?: string;
}

export function BillingClient() {
  const { tier, expiresAt, loading, inmailCreditsUsed, inmailCreditsLimit, inmailCreditsRemaining, refresh } = usePremium();
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetchSubscription();
  }, []);

  const fetchSubscription = async () => {
    try {
      const res = await fetch("/api/premium");
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription);
      }
    } catch (error) {
      console.error("Error fetching subscription:", error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleCancelSubscription = async () => {
    setCanceling(true);
    setMessage(null);

    try {
      const res = await fetch("/api/premium", {
        method: "DELETE"
      });

      if (res.ok) {
        const data = await res.json();
        setMessage({ type: "success", text: data.message });
        await fetchSubscription();
        await refresh();
      } else {
        const error = await res.json();
        setMessage({ type: "error", text: error.error || "Failed to cancel subscription" });
      }
    } catch (error) {
      setMessage({ type: "error", text: "An error occurred while canceling" });
    } finally {
      setCanceling(false);
    }
  };

  if (loading || loadingData) {
    return (
      <>
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </>
    );
  }

  const tierName = getTierDisplayName(tier);
  const tierPrice = getTierPrice(tier);

  return (
    <>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold text-gray-900">
            Billing & Subscription
          </h1>
          <PremiumBadge />
        </div>
        <p className="text-gray-600">
          Manage your subscription and billing information
        </p>
      </div>

      {message && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            message.type === "success"
              ? "bg-green-50 border border-green-200 text-green-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Current Plan */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Current Plan
        </h2>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-2xl font-bold text-gray-900">
              {tierName}
            </p>
            {tier !== "FREE" && (
              <p className="text-gray-600">
                ${tierPrice.toFixed(2)} / month
              </p>
            )}
          </div>
          {tier === "FREE" && (
            <Link
              href="/premium"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Upgrade Plan
            </Link>
          )}
        </div>

        {expiresAt && (
          <p className="text-sm text-gray-600">
            {subscription?.cancelAtPeriodEnd ? (
              <span className="text-yellow-600 font-medium">
                Your subscription will end on {new Date(expiresAt).toLocaleDateString()}
              </span>
            ) : (
              <>Renews on {new Date(expiresAt).toLocaleDateString()}</>
            )}
          </p>
        )}
      </div>

      {/* Usage Stats */}
      {tier !== "FREE" && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Usage This Month
          </h2>
          
          {/* InMail Credits */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                InMail Credits
              </span>
              <span className="text-sm text-gray-600">
                {inmailCreditsRemaining} of {inmailCreditsLimit} remaining
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${(inmailCreditsUsed / inmailCreditsLimit) * 100}%` }}
              ></div>
            </div>
          </div>

          <p className="text-xs text-gray-500 mt-4">
            Usage resets on the 1st of each month
          </p>
        </div>
      )}

      {/* Subscription Details */}
      {subscription && tier !== "FREE" && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Subscription Details
          </h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-gray-600">Status</dt>
              <dd className="font-medium text-gray-900">
                {subscription.status === "ACTIVE" ? (
                  <span className="text-green-600">Active</span>
                ) : (
                  <span className="text-gray-600">{subscription.status}</span>
                )}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Billing Cycle</dt>
              <dd className="font-medium text-gray-900">Monthly</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Current Period</dt>
              <dd className="font-medium text-gray-900">
                {new Date(subscription.currentPeriodStart).toLocaleDateString()} -{" "}
                {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Manage Subscription Actions */}
      {tier !== "FREE" && subscription && !subscription.cancelAtPeriodEnd && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Manage Subscription
          </h2>
          <div className="space-y-4">
            <Link
              href="/premium"
              className="block w-full sm:w-auto px-4 py-2 text-center border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Change Plan
            </Link>
            <button
              onClick={() => setShowCancelModal(true)}
              disabled={canceling}
              className="block w-full sm:w-auto px-4 py-2 text-center border border-red-300 rounded-lg text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              {canceling ? "Canceling..." : "Cancel Subscription"}
            </button>
          </div>
        </div>
      )}

      {/* Upgrade CTA for Free Users */}
      {tier === "FREE" && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200 p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Ready to unlock more?
          </h2>
          <p className="text-gray-600 mb-6">
            Upgrade to Premium and get access to powerful features that help you stand out
          </p>
          <Link
            href="/premium"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            View Premium Plans
          </Link>
        </div>
      )}

      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel subscription?"
      >
        <p className="text-sm text-gray-600 mb-6">
          You’ll continue to have access until the end of your current billing period.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowCancelModal(false)}
            className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Keep Subscription
          </button>
          <button
            onClick={async () => {
              setShowCancelModal(false);
              await handleCancelSubscription();
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Cancel Subscription
          </button>
        </div>
      </Modal>
    </>
  );
}
