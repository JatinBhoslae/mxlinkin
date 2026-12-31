/**
 * Lead Scoring Algorithm
 * Calculates lead quality score based on multiple factors
 */

export interface LeadScoringFactors {
  // Profile completeness (0-25 points)
  hasPhoto: boolean;
  hasHeadline: boolean;
  hasExperience: boolean;
  hasEducation: boolean;
  hasSkills: boolean;

  // Activity level (0-25 points)
  recentActivity: number; // days since last activity
  postFrequency: number; // posts per month
  engagementRate: number; // 0-100

  // Network strength (0-20 points)
  connectionCount: number;
  mutualConnections: number;
  
  // Job relevance (0-30 points)
  titleMatch: number; // 0-10 (exact match score)
  industryMatch: number; // 0-10
  seniorityLevel: number; // 0-10 (higher = more senior)
}

export interface LeadScore {
  total: number; // 0-100
  breakdown: {
    profile: number;
    activity: number;
    network: number;
    relevance: number;
  };
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  priority: 'hot' | 'warm' | 'cold';
}

/**
 * Calculate profile completeness score (0-25)
 */
function calculateProfileScore(factors: LeadScoringFactors): number {
  let score = 0;
  if (factors.hasPhoto) score += 5;
  if (factors.hasHeadline) score += 5;
  if (factors.hasExperience) score += 5;
  if (factors.hasEducation) score += 5;
  if (factors.hasSkills) score += 5;
  return score;
}

/**
 * Calculate activity score (0-25)
 */
function calculateActivityScore(factors: LeadScoringFactors): number {
  let score = 0;

  // Recent activity (0-10)
  if (factors.recentActivity <= 7) {
    score += 10;
  } else if (factors.recentActivity <= 30) {
    score += 7;
  } else if (factors.recentActivity <= 90) {
    score += 4;
  }

  // Post frequency (0-8)
  if (factors.postFrequency >= 10) {
    score += 8;
  } else if (factors.postFrequency >= 5) {
    score += 5;
  } else if (factors.postFrequency >= 1) {
    score += 2;
  }

  // Engagement rate (0-7)
  score += Math.min(7, Math.floor(factors.engagementRate / 15));

  return Math.min(25, score);
}

/**
 * Calculate network strength score (0-20)
 */
function calculateNetworkScore(factors: LeadScoringFactors): number {
  let score = 0;

  // Connection count (0-10)
  if (factors.connectionCount >= 500) {
    score += 10;
  } else if (factors.connectionCount >= 100) {
    score += 7;
  } else if (factors.connectionCount >= 50) {
    score += 5;
  } else if (factors.connectionCount >= 10) {
    score += 3;
  }

  // Mutual connections (0-10)
  if (factors.mutualConnections >= 10) {
    score += 10;
  } else if (factors.mutualConnections >= 5) {
    score += 7;
  } else if (factors.mutualConnections >= 2) {
    score += 5;
  } else if (factors.mutualConnections >= 1) {
    score += 3;
  }

  return score;
}

/**
 * Calculate job relevance score (0-30)
 */
function calculateRelevanceScore(factors: LeadScoringFactors): number {
  return factors.titleMatch + factors.industryMatch + factors.seniorityLevel;
}

/**
 * Main lead scoring function
 */
export function calculateLeadScore(factors: LeadScoringFactors): LeadScore {
  const profile = calculateProfileScore(factors);
  const activity = calculateActivityScore(factors);
  const network = calculateNetworkScore(factors);
  const relevance = calculateRelevanceScore(factors);

  const total = profile + activity + network + relevance;

  // Determine grade
  let grade: LeadScore['grade'];
  if (total >= 90) grade = 'A+';
  else if (total >= 80) grade = 'A';
  else if (total >= 70) grade = 'B';
  else if (total >= 60) grade = 'C';
  else grade = 'D';

  // Determine priority
  let priority: LeadScore['priority'];
  if (total >= 80) priority = 'hot';
  else if (total >= 60) priority = 'warm';
  else priority = 'cold';

  return {
    total,
    breakdown: {
      profile,
      activity,
      network,
      relevance,
    },
    grade,
    priority,
  };
}

/**
 * Get title match score based on search keywords
 */
export function calculateTitleMatch(
  userTitle: string,
  searchKeywords: string[]
): number {
  if (!userTitle || searchKeywords.length === 0) return 0;

  const titleLower = userTitle.toLowerCase();
  let matchScore = 0;

  for (const keyword of searchKeywords) {
    const keywordLower = keyword.toLowerCase();
    if (titleLower.includes(keywordLower)) {
      // Exact match gets higher score
      if (titleLower === keywordLower) {
        matchScore += 10;
      } else {
        matchScore += 5;
      }
    }
  }

  return Math.min(10, matchScore);
}

/**
 * Get industry match score
 */
export function calculateIndustryMatch(
  userIndustry: string | null,
  targetIndustries: string[]
): number {
  if (!userIndustry || targetIndustries.length === 0) return 0;

  const industryLower = userIndustry.toLowerCase();
  for (const target of targetIndustries) {
    if (industryLower.includes(target.toLowerCase())) {
      return 10;
    }
  }

  return 0;
}

/**
 * Calculate seniority level (0-10)
 */
export function calculateSeniorityLevel(title: string | null): number {
  if (!title) return 0;

  const titleLower = title.toLowerCase();

  // C-level
  if (
    titleLower.includes('ceo') ||
    titleLower.includes('cto') ||
    titleLower.includes('cfo') ||
    titleLower.includes('coo') ||
    titleLower.includes('chief')
  ) {
    return 10;
  }

  // VP/Director level
  if (
    titleLower.includes('vp') ||
    titleLower.includes('vice president') ||
    titleLower.includes('director') ||
    titleLower.includes('head of')
  ) {
    return 8;
  }

  // Manager/Lead level
  if (
    titleLower.includes('manager') ||
    titleLower.includes('lead') ||
    titleLower.includes('principal')
  ) {
    return 6;
  }

  // Senior level
  if (titleLower.includes('senior') || titleLower.includes('sr.')) {
    return 4;
  }

  // Mid-level
  return 2;
}

/**
 * Buying signals detection
 */
export interface BuyingSignal {
  type: 'job_change' | 'company_growth' | 'funding' | 'hiring' | 'tech_adoption' | 'engagement';
  strength: 'strong' | 'moderate' | 'weak';
  description: string;
  detectedAt: Date;
}

export function detectBuyingSignals(leadData: {
  recentJobChange?: boolean;
  companyGrowthRate?: number;
  recentFunding?: boolean;
  isHiring?: boolean;
  recentEngagement?: number;
}): BuyingSignal[] {
  const signals: BuyingSignal[] = [];

  // Job change signal
  if (leadData.recentJobChange) {
    signals.push({
      type: 'job_change',
      strength: 'strong',
      description: 'Recently changed jobs - open to new solutions',
      detectedAt: new Date(),
    });
  }

  // Company growth signal
  if (leadData.companyGrowthRate && leadData.companyGrowthRate > 20) {
    signals.push({
      type: 'company_growth',
      strength: 'strong',
      description: `Company growing at ${leadData.companyGrowthRate}% - likely needs scaling solutions`,
      detectedAt: new Date(),
    });
  }

  // Funding signal
  if (leadData.recentFunding) {
    signals.push({
      type: 'funding',
      strength: 'strong',
      description: 'Company recently received funding - budget available',
      detectedAt: new Date(),
    });
  }

  // Hiring signal
  if (leadData.isHiring) {
    signals.push({
      type: 'hiring',
      strength: 'moderate',
      description: 'Company actively hiring - growth mode',
      detectedAt: new Date(),
    });
  }

  // Engagement signal
  if (leadData.recentEngagement && leadData.recentEngagement > 5) {
    signals.push({
      type: 'engagement',
      strength: 'moderate',
      description: 'High recent engagement - interested and active',
      detectedAt: new Date(),
    });
  }

  return signals;
}
