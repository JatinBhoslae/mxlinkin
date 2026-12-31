/**
 * Feature flags configuration for MXLinkin
 * Controls optional services like Redis caching and email notifications
 * All features are disabled by default for security
 */

import { readFeatureFlagsOverridesSync, StoredFeatureFlagsWithCalls } from "@/lib/feature-flags-store";

export interface FeatureFlags {
  // Caching
  redis: {
    enabled: boolean;
    description: string;
  };

  // Email & Notifications
  email: {
    enabled: boolean;
    provider: "sendgrid" | "smtp" | "resend" | "ses";
    description: string;
  };

  // Live streaming
  liveStreaming: {
    enabled: boolean;
    description: string;
  };

  // Contacts import
  contactsImport: {
    enabled: boolean;
    supportedProviders: ('google' | 'outlook' | 'csv')[];
    description: string;
  };

  // WebRTC TURN relay
  webrtcTurn: {
    enabled: boolean;
    stunServers: string[];
    description: string;
  };

  // Video processing
  videoProcessing: {
    enabled: boolean;
    maxFileSizeMB: number;
    acceptedFormats: string[];
    description: string;
  };

  // Audio & Video calls in messaging
  calls: {
    enabled: boolean;
    premiumOnly: boolean;
    description: string;
  };

  // Future features
  [key: string]: unknown;
}

// Default feature flags - all disabled by default for security
export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  calls: {
    enabled: true,
    premiumOnly: false,
    description: 'Audio and video calls inside message windows',
  },
  redis: {
    enabled: false,
    description: "Redis caching for improved performance",
  },
  email: {
    enabled: false,
    provider: "smtp",
    description: "Email notifications for users",
  },
  liveStreaming: {
    enabled: false,
    description: "Live streaming for events and courses",
  },
  contactsImport: {
    enabled: false,
    supportedProviders: ['csv'],
    description: 'Import contacts from Google, Outlook, or CSV to grow your network',
  },
  webrtcTurn: {
    enabled: false,
    stunServers: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'],
    description: 'TURN server relay for WebRTC calls in restrictive network environments',
  },
  videoProcessing: {
    enabled: false,
    maxFileSizeMB: 500,
    acceptedFormats: ['video/mp4', 'video/webm', 'video/quicktime'],
    description: 'Video upload and processing pipeline for posts, stories, and profiles',
  },
};

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  return fallback;
}

/**
 * Get feature flags from environment or database
 * Environment variables take precedence over defaults
 */
export function getFeatureFlags(): FeatureFlags {
  const persisted = readFeatureFlagsOverridesSync();

  const redisEnabled = parseBoolean(
    persisted.redis?.enabled,
    parseBoolean(process.env.FEATURE_REDIS_ENABLED, DEFAULT_FEATURE_FLAGS.redis.enabled)
  );

  const emailEnabled = parseBoolean(
    persisted.email?.enabled,
    parseBoolean(process.env.FEATURE_EMAIL_ENABLED, DEFAULT_FEATURE_FLAGS.email.enabled)
  );

  const liveStreamingEnabled = parseBoolean(
    persisted.liveStreaming?.enabled,
    parseBoolean(process.env.LIVE_STREAMING_ENABLED, DEFAULT_FEATURE_FLAGS.liveStreaming.enabled)
  );

  const contactsImportEnabled = parseBoolean(
    persisted.contactsImport?.enabled,
    parseBoolean(process.env.CONTACTS_IMPORT_ENABLED, DEFAULT_FEATURE_FLAGS.contactsImport.enabled)
  );

  const contactsImportProviders =
    (persisted.contactsImport?.supportedProviders as ('google' | 'outlook' | 'csv')[] | undefined) ??
    DEFAULT_FEATURE_FLAGS.contactsImport.supportedProviders;

  const videoProcessingEnabled = parseBoolean(
    persisted.videoProcessing?.enabled,
    parseBoolean(process.env.VIDEO_PROCESSING_ENABLED, DEFAULT_FEATURE_FLAGS.videoProcessing.enabled)
  );

  const videoProcessingMaxFileSizeMB =
    persisted.videoProcessing?.maxFileSizeMB ??
    DEFAULT_FEATURE_FLAGS.videoProcessing.maxFileSizeMB;

  const videoProcessingAcceptedFormats =
    (persisted.videoProcessing?.acceptedFormats as string[] | undefined) ??
    DEFAULT_FEATURE_FLAGS.videoProcessing.acceptedFormats;

  const emailProvider =
    persisted.email?.provider || process.env.EMAIL_PROVIDER || DEFAULT_FEATURE_FLAGS.email.provider;

  const webrtcTurnEnabled = parseBoolean(
    persisted.webrtcTurn?.enabled,
    parseBoolean(process.env.WEBRTC_TURN_ENABLED, DEFAULT_FEATURE_FLAGS.webrtcTurn.enabled)
  );

  const webrtcTurnStunServers: string[] =
    (persisted.webrtcTurn?.stunServers as string[] | undefined) ??
    DEFAULT_FEATURE_FLAGS.webrtcTurn.stunServers;

  const callsEnabled = parseBoolean(
    (persisted as StoredFeatureFlagsWithCalls).calls?.enabled,
    parseBoolean(process.env.CALLS_ENABLED, true)
  );

  const callsPremiumOnly = parseBoolean(
    (persisted as StoredFeatureFlagsWithCalls).calls?.premiumOnly,
    parseBoolean(process.env.CALLS_PREMIUM_ONLY, false)
  );

  return {
    redis: {
      enabled: redisEnabled,
      description: "Redis caching for improved performance",
    },
    email: {
      enabled: emailEnabled,
      provider: emailProvider as FeatureFlags['email']['provider'],
      description: "Email notifications for users",
    },
    liveStreaming: {
      enabled: liveStreamingEnabled,
      description: "Live streaming for events and courses",
    },
    contactsImport: {
      enabled: contactsImportEnabled,
      supportedProviders: contactsImportProviders,
      description: 'Import contacts from Google, Outlook, or CSV to grow your network',
    },
    webrtcTurn: {
      enabled: webrtcTurnEnabled,
      stunServers: webrtcTurnStunServers,
      description: 'TURN server relay for WebRTC calls in restrictive network environments',
    },
    videoProcessing: {
      enabled: videoProcessingEnabled,
      maxFileSizeMB: videoProcessingMaxFileSizeMB,
      acceptedFormats: videoProcessingAcceptedFormats,
      description: 'Video upload and processing pipeline for posts, stories, and profiles',
    },
    calls: {
      enabled: callsEnabled,
      premiumOnly: callsPremiumOnly,
      description: 'Audio and video calls inside message windows',
    },
  };
}

/**
 * Check if a feature is enabled
 */
export function isFeatureEnabled(featureName: string): boolean {
  const flags = getFeatureFlags();
  const feature = flags[featureName] as { enabled?: boolean } | undefined;
  
  if (!feature) {
    console.warn(`Feature flag '${featureName}' not found`);
    return false;
  }

  return feature.enabled === true;
}

/**
 * Check specific feature statuses
 */
export function isRedisEnabled(): boolean {
  return isFeatureEnabled("redis");
}

export function isEmailEnabled(): boolean {
  return isFeatureEnabled("email");
}

export function isLiveStreamingEnabled(): boolean {
  return isFeatureEnabled("liveStreaming");
}

export function isContactsImportEnabled(): boolean {
  return isFeatureEnabled('contactsImport');
}

export function isVideoProcessingEnabled(): boolean {
  return isFeatureEnabled('videoProcessing');
}

export function isWebrtcTurnEnabled(): boolean {
  return isFeatureEnabled('webrtcTurn');
}
