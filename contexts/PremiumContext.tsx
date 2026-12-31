"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  PremiumTier,
  PremiumFeature,
  hasFeatureAccess,
  getEffectiveTier,
  getTierDisplayName,
  INMAIL_LIMITS,
} from "@/lib/premium";

interface PremiumContextType {
  tier: PremiumTier;
  expiresAt: Date | null;
  loading: boolean;
  hasAccess: (feature: PremiumFeature) => boolean;
  refresh: () => Promise<void>;
  inmailCreditsUsed: number;
  inmailCreditsLimit: number;
  inmailCreditsRemaining: number;
}

const PremiumContext = createContext<PremiumContextType | undefined>(
  undefined
);

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [tier, setTier] = useState<PremiumTier>("FREE");
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [inmailCreditsUsed, setInmailCreditsUsed] = useState(0);

  const fetchPremiumStatus = async () => {
    try {
      const res = await fetch("/api/premium");
      if (res.ok) {
        const data = await res.json();
        setTier(data.premiumTier);
        setExpiresAt(data.premiumExpiresAt ? new Date(data.premiumExpiresAt) : null);
        setInmailCreditsUsed(data.inmailCreditsUsed || 0);
      }
    } catch (error) {
      console.error("Error fetching premium status:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "loading") {
      return;
    }

    if (!session?.user?.id) {
      setTier("FREE");
      setExpiresAt(null);
      setInmailCreditsUsed(0);
      setLoading(false);
      return;
    }

    fetchPremiumStatus();
  }, [session?.user?.id, status]);

  const hasAccess = (feature: PremiumFeature) => {
    const effectiveTier = getEffectiveTier(tier, expiresAt);
    return hasFeatureAccess(effectiveTier, feature);
  };

  const refresh = async () => {
    setLoading(true);
    await fetchPremiumStatus();
  };

  const inmailCreditsLimit = INMAIL_LIMITS[tier];
  const inmailCreditsRemaining = Math.max(0, inmailCreditsLimit - inmailCreditsUsed);

  return (
    <PremiumContext.Provider
      value={{
        tier,
        expiresAt,
        loading,
        hasAccess,
        refresh,
        inmailCreditsUsed,
        inmailCreditsLimit,
        inmailCreditsRemaining,
      }}
    >
      {children}
    </PremiumContext.Provider>
  );
}

export function usePremium() {
  const context = useContext(PremiumContext);
  if (context === undefined) {
    throw new Error("usePremium must be used within a PremiumProvider");
  }
  return context;
}

/**
 * Hook to check if user has access to a specific feature
 */
export function useFeatureAccess(feature: PremiumFeature) {
  const { hasAccess, loading, tier } = usePremium();
  return {
    hasAccess: hasAccess(feature),
    loading,
    tier,
    tierName: getTierDisplayName(tier),
  };
}
