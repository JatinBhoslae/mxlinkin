/**
 * Premium Feature Flag System
 * Centralized permission checking for premium features
 */

export type PremiumTier = "FREE" | "PREMIUM" | "BUSINESS" | "SALES_NAVIGATOR" | "RECRUITER_LITE";

export type PremiumFeature =
  | "profile_views"
  | "inmail"
  | "advanced_search"
  | "unlimited_browsing"
  | "learning_courses"
  | "applicant_insights"
  | "business_insights"
  | "company_analytics"
  | "sales_navigator"
  | "lead_search"
  | "crm_integration"
  | "recruiter_search"
  | "ats_integration"
  | "team_collaboration"
  | "content_scheduling"
  | "competitor_insights";

/**
 * Feature access matrix - defines which tier has access to which features
 */
const FEATURE_ACCESS: Record<PremiumFeature, PremiumTier[]> = {
  // Premium tier features
  profile_views: ["PREMIUM", "BUSINESS", "SALES_NAVIGATOR", "RECRUITER_LITE"],
  inmail: ["PREMIUM", "BUSINESS", "SALES_NAVIGATOR", "RECRUITER_LITE"],
  advanced_search: ["PREMIUM", "BUSINESS", "SALES_NAVIGATOR", "RECRUITER_LITE"],
  unlimited_browsing: ["PREMIUM", "BUSINESS", "SALES_NAVIGATOR", "RECRUITER_LITE"],
  learning_courses: ["PREMIUM", "BUSINESS", "SALES_NAVIGATOR", "RECRUITER_LITE"],
  applicant_insights: ["PREMIUM", "BUSINESS", "RECRUITER_LITE"],

  // Business tier features
  business_insights: ["BUSINESS", "SALES_NAVIGATOR"],
  company_analytics: ["BUSINESS", "SALES_NAVIGATOR"],
  team_collaboration: ["BUSINESS", "SALES_NAVIGATOR", "RECRUITER_LITE"],
  content_scheduling: ["BUSINESS", "SALES_NAVIGATOR"],
  competitor_insights: ["BUSINESS", "SALES_NAVIGATOR"],

  // Sales Navigator features
  sales_navigator: ["SALES_NAVIGATOR"],
  lead_search: ["SALES_NAVIGATOR"],
  crm_integration: ["SALES_NAVIGATOR"],

  // Recruiter features
  recruiter_search: ["RECRUITER_LITE"],
  ats_integration: ["RECRUITER_LITE"],
};

/**
 * InMail credit limits per tier per month
 */
export const INMAIL_LIMITS: Record<PremiumTier, number> = {
  FREE: 0,
  PREMIUM: 5,
  BUSINESS: 15,
  SALES_NAVIGATOR: 50,
  RECRUITER_LITE: 30,
};

/**
 * Connection limits per tier
 */
export const CONNECTION_LIMITS: Record<PremiumTier, number | null> = {
  FREE: 100,
  PREMIUM: null, // unlimited
  BUSINESS: null,
  SALES_NAVIGATOR: null,
  RECRUITER_LITE: null,
};

/**
 * Check if a user has access to a specific premium feature
 */
export function hasFeatureAccess(
  userTier: PremiumTier,
  feature: PremiumFeature
): boolean {
  const allowedTiers = FEATURE_ACCESS[feature];
  return allowedTiers.includes(userTier);
}

/**
 * Check if premium tier is active (not expired)
 */
export function isPremiumActive(
  tier: PremiumTier,
  expiresAt: Date | null
): boolean {
  if (tier === "FREE") return false;
  // null expiry = lifetime / demo non-expiring entitlement
  if (!expiresAt) return true;
  return new Date(expiresAt) > new Date();
}

/**
 * Get effective tier (consider expiration)
 */
export function getEffectiveTier(
  tier: PremiumTier,
  expiresAt: Date | null
): PremiumTier {
  if (isPremiumActive(tier, expiresAt)) {
    return tier;
  }
  return "FREE";
}

/**
 * Get all features available for a tier
 */
export function getTierFeatures(tier: PremiumTier): PremiumFeature[] {
  return (Object.keys(FEATURE_ACCESS) as PremiumFeature[]).filter((feature) =>
    FEATURE_ACCESS[feature].includes(tier)
  );
}

/**
 * Check if user can send InMail
 */
export function canSendInMail(
  tier: PremiumTier,
  usedCredits: number
): boolean {
  const limit = INMAIL_LIMITS[tier];
  return usedCredits < limit;
}

/**
 * Get remaining InMail credits
 */
export function getRemainingInMailCredits(
  tier: PremiumTier,
  usedCredits: number
): number {
  const limit = INMAIL_LIMITS[tier];
  return Math.max(0, limit - usedCredits);
}

/**
 * Check if user can add more connections
 */
export function canAddConnection(
  tier: PremiumTier,
  currentConnections: number
): boolean {
  const limit = CONNECTION_LIMITS[tier];
  if (limit === null) return true; // unlimited
  return currentConnections < limit;
}

/**
 * Get tier display name
 */
export function getTierDisplayName(tier: PremiumTier): string {
  const names: Record<PremiumTier, string> = {
    FREE: "Free",
    PREMIUM: "Premium",
    BUSINESS: "Business",
    SALES_NAVIGATOR: "Sales Navigator",
    RECRUITER_LITE: "Recruiter Lite",
  };
  return names[tier];
}

/**
 * Get tier monthly price
 */
export function getTierPrice(tier: PremiumTier): number {
  const prices: Record<PremiumTier, number> = {
    FREE: 0,
    PREMIUM: 29.99,
    BUSINESS: 59.99,
    SALES_NAVIGATOR: 99.99,
    RECRUITER_LITE: 119.99,
  };
  return prices[tier];
}

/**
 * Tier hierarchy - used for upgrade suggestions
 */
export const TIER_HIERARCHY: PremiumTier[] = [
  "FREE",
  "PREMIUM",
  "BUSINESS",
  "SALES_NAVIGATOR",
  "RECRUITER_LITE",
];

/**
 * Get upgrade path suggestions
 */
export function getUpgradeSuggestion(
  currentTier: PremiumTier,
  feature: PremiumFeature
): PremiumTier | null {
  const allowedTiers = FEATURE_ACCESS[feature];
  const currentIndex = TIER_HIERARCHY.indexOf(currentTier);

  // Find the lowest tier that has access to this feature
  for (const tier of TIER_HIERARCHY.slice(currentIndex + 1)) {
    if (allowedTiers.includes(tier)) {
      return tier;
    }
  }

  return null;
}

/**
 * Feature display names for UI
 */
export const FEATURE_NAMES: Record<PremiumFeature, string> = {
  profile_views: "See Who Viewed Your Profile",
  inmail: "InMail Messages",
  advanced_search: "Advanced Search Filters",
  unlimited_browsing: "Unlimited People Browsing",
  learning_courses: "MXLinkin Learning Courses",
  applicant_insights: "Applicant Insights",
  business_insights: "Business Insights",
  company_analytics: "Company Analytics",
  sales_navigator: "Sales Navigator",
  lead_search: "Advanced Lead Search",
  crm_integration: "CRM Integration",
  recruiter_search: "Advanced Recruiter Search",
  ats_integration: "ATS Integration",
  team_collaboration: "Team Collaboration Tools",
  content_scheduling: "Content Scheduling",
  competitor_insights: "Competitor Insights",
};
