"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AlertCircle, Check, X } from "lucide-react";

interface FeatureFlagsState {
  redis: {
    enabled: boolean;
    description: string;
  };
  email: {
    enabled: boolean;
    provider: string;
    description: string;
  };
  liveStreaming: {
    enabled: boolean;
    description: string;
  };
  contactsImport: {
    enabled: boolean;
    supportedProviders: string[];
    description: string;
  };
  videoProcessing: {
    enabled: boolean;
    maxFileSizeMB: number;
    acceptedFormats: string[];
    description: string;
  };
  webrtcTurn: {
    enabled: boolean;
    stunServers: string[];
    description: string;
  };
}

const DEFAULT_FLAGS: FeatureFlagsState = {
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
    supportedProviders: ["csv"],
    description: "Import contacts from Google, Outlook, or CSV to grow your network",
  },
  videoProcessing: {
    enabled: false,
    maxFileSizeMB: 500,
    acceptedFormats: ["video/mp4", "video/webm", "video/quicktime"],
    description: "Video upload and processing pipeline for posts, stories, and profiles",
  },
  webrtcTurn: {
    enabled: false,
    stunServers: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"],
    description: "TURN server relay for WebRTC calls in restrictive network environments",
  },
};

export function FeatureFlagsPanel() {
  const [flags, setFlags] = useState<FeatureFlagsState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchFeatureFlags();
  }, []);

  const fetchFeatureFlags = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/feature-flags");
      if (!response.ok) throw new Error("Failed to fetch feature flags");
      const data = await response.json();
      setFlags(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const toggleFlag = async (flag: string, currentValue: boolean) => {
    if (!flags) return;

    try {
      setSaving(true);
      const newFlags = { ...flags };
      
      if (flag === "redis") {
        newFlags.redis.enabled = !currentValue;
      } else if (flag === "email") {
        newFlags.email.enabled = !currentValue;
      } else if (flag === "liveStreaming") {
        newFlags.liveStreaming.enabled = !currentValue;
      } else if (flag === "contactsImport") {
        newFlags.contactsImport.enabled = !currentValue;
      } else if (flag === "videoProcessing") {
        newFlags.videoProcessing.enabled = !currentValue;
      } else if (flag === "webrtcTurn") {
        newFlags.webrtcTurn.enabled = !currentValue;
      }

      const response = await fetch("/api/admin/feature-flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newFlags),
      });

      if (!response.ok) throw new Error("Failed to update feature flags");
      const payload = await response.json();
      
      setFlags(newFlags);
      setError(null);
      setSaveMessage(payload?.message || "Feature flags updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
      setSaveMessage(null);
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = async () => {
    try {
      setSaving(true);
      const response = await fetch("/api/admin/feature-flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(DEFAULT_FLAGS),
      });

      if (!response.ok) throw new Error("Failed to reset feature flags");
      const payload = await response.json();
      setFlags(DEFAULT_FLAGS);
      setError(null);
      setSaveMessage(payload?.message || "Feature flags reset to defaults.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset feature flags");
      setSaveMessage(null);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading feature flags...</div>;
  }

  if (!flags) {
    return <div className="text-center py-8 text-red-600">Failed to load feature flags</div>;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-red-900">Error</h3>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      {saveMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800 text-sm">{saveMessage}</p>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={resetToDefaults}
          disabled={saving}
          className="bg-gray-100 text-gray-700 hover:bg-gray-200"
        >
          Reset to defaults
        </Button>
      </div>

      {/* Redis Feature Flag */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">Redis Cache</h3>
              {flags.redis.enabled ? (
                <Check className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <Button
              onClick={() => toggleFlag("redis", flags.redis.enabled)}
              disabled={saving}
              className={
                flags.redis.enabled
                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }
            >
              {flags.redis.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">{flags.redis.description}</p>
        </div>
        <div className="p-6">
          <p className="text-sm text-gray-600 mb-3">
            {flags.redis.enabled
              ? "✓ Redis caching is active. All cache operations will use Redis."
              : "○ Redis caching is disabled. All cache operations will be skipped."}
          </p>
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-2 rounded mb-3">
            Redis enable/disable requires an app restart to reinitialize the Redis client.
          </p>
          <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
            FEATURE_REDIS_ENABLED={flags.redis.enabled ? "true" : "false"}
          </p>
        </div>
      </Card>

      {/* Email Feature Flag */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">Email Notifications</h3>
              {flags.email.enabled ? (
                <Check className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <Button
              onClick={() => toggleFlag("email", flags.email.enabled)}
              disabled={saving}
              className={
                flags.email.enabled
                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }
            >
              {flags.email.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">{flags.email.description}</p>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">
            {flags.email.enabled
              ? `✓ Email notifications are active using ${flags.email.provider} provider.`
              : "○ Email notifications are disabled. No emails will be sent."}
          </p>
          
          <div className="bg-blue-50 border border-blue-200 rounded p-4">
            <p className="font-semibold text-blue-900 text-sm mb-1">Current Email Provider:</p>
            <p className="text-blue-800 font-mono text-sm mb-2">{flags.email.provider}</p>
            <p className="text-xs text-blue-700">
              Configure the email provider via EMAIL_PROVIDER environment variable.
              <br />
              Supported: sendgrid, ses, resend, console
            </p>
          </div>

          <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
            FEATURE_EMAIL_ENABLED={flags.email.enabled ? "true" : "false"}
          </p>
        </div>
      </Card>

      {/* Live Streaming Feature Flag */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">Live Streaming</h3>
              <span className="text-[11px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">
                Non-persistent
              </span>
              {flags.liveStreaming.enabled ? (
                <Check className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <Button
              onClick={() => toggleFlag("liveStreaming", flags.liveStreaming.enabled)}
              disabled={saving}
              className={
                flags.liveStreaming.enabled
                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }
            >
              {flags.liveStreaming.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">{flags.liveStreaming.description}</p>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-sm text-gray-600">
            {flags.liveStreaming.enabled
              ? "✓ Live streaming is active for events and courses."
              : "○ Live streaming is disabled. Live pages and APIs return a friendly message."}
          </p>
          <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
            <p className="font-semibold text-yellow-900 text-sm mb-1">Optional setup</p>
            <p className="text-xs text-yellow-800">
              Enabling live streaming may require running the LiveStream migration if you haven’t already.
            </p>
          </div>
          <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
            LIVE_STREAMING_ENABLED={flags.liveStreaming.enabled ? "true" : "false"}
          </p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">Contacts Import</h3>
              {flags.contactsImport.enabled ? (
                <Check className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <Button
              onClick={() => toggleFlag("contactsImport", flags.contactsImport.enabled)}
              disabled={saving}
              className={
                flags.contactsImport.enabled
                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }
            >
              {flags.contactsImport.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">{flags.contactsImport.description}</p>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-sm text-gray-600">
            {flags.contactsImport.enabled
              ? "✓ Contacts import routes are active. CSV works immediately; OAuth providers depend on external app credentials."
              : "○ Contacts import is disabled. Import endpoints return a friendly unavailable response."}
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded p-4">
            <p className="font-semibold text-blue-900 text-sm mb-1">Supported providers</p>
            <p className="text-blue-800 text-sm">{flags.contactsImport.supportedProviders.join(", ")}</p>
          </div>
          <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
            CONTACTS_IMPORT_ENABLED={flags.contactsImport.enabled ? "true" : "false"}
          </p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">Video Processing</h3>
              {flags.videoProcessing.enabled ? (
                <Check className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <Button
              onClick={() => toggleFlag("videoProcessing", flags.videoProcessing.enabled)}
              disabled={saving}
              className={
                flags.videoProcessing.enabled
                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }
            >
              {flags.videoProcessing.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">{flags.videoProcessing.description}</p>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-sm text-gray-600">
            {flags.videoProcessing.enabled
              ? "✓ Video upload, status polling, and processing routes are active. Local storage works now; Mux or Cloudinary can be plugged in later."
              : "○ Video upload and processing is disabled. Upload endpoints return a friendly unavailable response."}
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded p-4">
            <p className="font-semibold text-blue-900 text-sm mb-1">Pipeline limits</p>
            <p className="text-blue-800 text-sm mb-1">Max file size: {flags.videoProcessing.maxFileSizeMB}MB</p>
            <p className="text-xs text-blue-700">Accepted: {flags.videoProcessing.acceptedFormats.join(", ")}</p>
          </div>
          <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
            VIDEO_PROCESSING_ENABLED={flags.videoProcessing.enabled ? "true" : "false"}
          </p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">WebRTC TURN Relay</h3>
              {flags.webrtcTurn.enabled ? (
                <Check className="h-5 w-5 text-green-600" />
              ) : (
                <X className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <Button
              onClick={() => toggleFlag("webrtcTurn", flags.webrtcTurn.enabled)}
              disabled={saving}
              className={
                flags.webrtcTurn.enabled
                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }
            >
              {flags.webrtcTurn.enabled ? "Disable" : "Enable"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">{flags.webrtcTurn.description}</p>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-sm text-gray-600">
            {flags.webrtcTurn.enabled
              ? "✓ ICE configuration can include TURN credentials when the TURN environment variables are configured."
              : "○ WebRTC falls back to STUN-only configuration for peer-to-peer calls."}
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded p-4">
            <p className="font-semibold text-blue-900 text-sm mb-1">Default STUN servers</p>
            <p className="text-xs text-blue-700 break-all">{flags.webrtcTurn.stunServers.join(", ")}</p>
          </div>
          <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
            WEBRTC_TURN_ENABLED={flags.webrtcTurn.enabled ? "true" : "false"}
          </p>
        </div>
      </Card>

      {/* Feature Flags Status Summary */}
      <Card className="overflow-hidden bg-gray-50">
        <div className="p-6 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Feature Status Summary</h3>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-sm">
            <strong>Redis:</strong>{" "}
            <span
              className={
                flags.redis.enabled ? "text-green-600 font-semibold" : "text-gray-500"
              }
            >
              {flags.redis.enabled ? "ENABLED ✓" : "DISABLED"}
            </span>
            <span className="text-xs text-amber-700 ml-2">(restart required)</span>
          </p>
          <p className="text-sm">
            <strong>Email:</strong>{" "}
            <span
              className={
                flags.email.enabled ? "text-green-600 font-semibold" : "text-gray-500"
              }
            >
              {flags.email.enabled ? "ENABLED ✓" : "DISABLED"}
            </span>
          </p>
          <p className="text-sm">
            <strong>Live Streaming:</strong>{" "}
            <span
              className={
                flags.liveStreaming.enabled ? "text-green-600 font-semibold" : "text-gray-500"
              }
            >
              {flags.liveStreaming.enabled ? "ENABLED ✓" : "DISABLED"}
            </span>
          </p>
          <p className="text-sm">
            <strong>Contacts Import:</strong>{" "}
            <span
              className={
                flags.contactsImport.enabled ? "text-green-600 font-semibold" : "text-gray-500"
              }
            >
              {flags.contactsImport.enabled ? "ENABLED ✓" : "DISABLED"}
            </span>
          </p>
          <p className="text-sm">
            <strong>Video Processing:</strong>{" "}
            <span
              className={
                flags.videoProcessing.enabled ? "text-green-600 font-semibold" : "text-gray-500"
              }
            >
              {flags.videoProcessing.enabled ? "ENABLED ✓" : "DISABLED"}
            </span>
          </p>
          <p className="text-sm">
            <strong>WebRTC TURN:</strong>{" "}
            <span
              className={
                flags.webrtcTurn.enabled ? "text-green-600 font-semibold" : "text-gray-500"
              }
            >
              {flags.webrtcTurn.enabled ? "ENABLED ✓" : "DISABLED"}
            </span>
          </p>
        </div>
      </Card>

      {/* Configuration Info */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex gap-3">
        <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-yellow-900 text-sm mb-1">Important</h4>
          <p className="text-yellow-800 text-sm">
            All features are disabled by default for security. Enable only the services you need.
            Changes from this panel are persisted in the app runtime settings and loaded on restart.
          </p>
        </div>
      </div>
    </div>
  );
}

