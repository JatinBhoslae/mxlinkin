"use client";

import { usePremium, useFeatureAccess } from "@/contexts/PremiumContext";
import { PremiumFeature, getUpgradeSuggestion, getTierDisplayName, getTierPrice } from "@/lib/premium";
import Link from "next/link";

interface PremiumGateProps {
  feature: PremiumFeature;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showUpgradePrompt?: boolean;
}

/**
 * Component to gate premium features
 * Shows upgrade prompt if user doesn't have access
 */
export function PremiumGate({
  feature,
  children,
  fallback,
  showUpgradePrompt = true,
}: PremiumGateProps) {
  const { hasAccess, loading, tier } = useFeatureAccess(feature);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (hasAccess) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showUpgradePrompt) {
    return null;
  }

  const suggestedTier = getUpgradeSuggestion(tier, feature);
  const tierName = suggestedTier ? getTierDisplayName(suggestedTier) : "Premium";
  const tierPrice = suggestedTier ? getTierPrice(suggestedTier) : 29.99;

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-8 text-center border-2 border-blue-200">
      <div className="max-w-md mx-auto">
        <svg
          className="mx-auto h-12 w-12 text-blue-600 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Premium Feature
        </h3>
        <p className="text-gray-600 mb-6">
          Upgrade to <span className="font-semibold">{tierName}</span> to unlock this feature
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/premium"
            className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            Upgrade for ${tierPrice}/mo
          </Link>
          <Link
            href="/premium"
            className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            Learn More
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Badge to show premium status
 */
export function PremiumBadge({ className = "" }: { className?: string }) {
  const { tier, loading } = usePremium();

  if (loading || tier === "FREE") {
    return null;
  }

  const tierName = getTierDisplayName(tier);

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-yellow-400 to-yellow-600 text-white ${className}`}
    >
      <svg
        className="w-3 h-3 mr-1"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      {tierName}
    </span>
  );
}

/**
 * Simple lock icon for premium features
 */
export function PremiumLockIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={`text-yellow-500 ${className}`}
      fill="currentColor"
      viewBox="0 0 20 20"
    >
      <path
        fillRule="evenodd"
        d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * Inline upgrade prompt
 */
interface UpgradePromptProps {
  feature: PremiumFeature;
  compact?: boolean;
}

export function UpgradePrompt({ feature, compact = false }: UpgradePromptProps) {
  const { tier } = usePremium();
  const suggestedTier = getUpgradeSuggestion(tier, feature);
  const tierName = suggestedTier ? getTierDisplayName(suggestedTier) : "Premium";

  if (compact) {
    return (
      <Link
        href="/premium"
        className="inline-flex items-center text-sm text-blue-600 hover:underline"
      >
        <PremiumLockIcon className="w-3 h-3 mr-1" />
        Upgrade to {tierName}
      </Link>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
      <div className="flex items-start">
        <PremiumLockIcon className="w-5 h-5 mt-0.5 mr-3" />
        <div className="flex-1">
          <p className="text-sm text-gray-900 font-medium">
            Premium Feature
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Upgrade to {tierName} to unlock this feature
          </p>
        </div>
        <Link
          href="/premium"
          className="ml-3 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Learn more →
        </Link>
      </div>
    </div>
  );
}
