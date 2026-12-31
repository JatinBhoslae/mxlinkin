"use client";

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { useSession } from "next-auth/react";
import { useToast } from "@/components/ui/Toast";
import Link from "next/link";
import { Bell, Mail, Monitor, CalendarDays, ShieldCheck } from "lucide-react";
import { PushNotificationSettings, type PushSettingsHandle } from "@/components/PushNotificationSettings";

interface NotificationPreferences {
  emailConnectionRequests: boolean
  emailNewMessages: boolean
  emailPostReactions: boolean
  emailPostComments: boolean
  emailJobAlerts: boolean
  emailJobApplications: boolean
  emailCourseUpdates: boolean
  emailGroupActivity: boolean
  emailWeeklyDigest: boolean
  inAppConnectionRequests: boolean
  inAppNewMessages: boolean
  inAppPostReactions: boolean
  inAppPostComments: boolean
  inAppJobAlerts: boolean
  inAppGroupActivity: boolean
  pushEnabled: boolean
  pushNewMessages: boolean
  pushJobAlerts: boolean
  pushNetworkUpdates: boolean
  pushLearning: boolean
  digestFrequency: string
  unsubscribeFromAll: boolean;
}

export default function NotificationSettingsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { data: session } = useSession();
  const { showToast } = useToast();
  const pushSettingsRef = useRef<PushSettingsHandle>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await fetch("/api/notifications/preferences");
      if (!response.ok) throw new Error("Failed to load notification preferences");
      const data = await response.json();
      setPreferences(data.preferences);
    } catch (err) {
      setError("Failed to load notification preferences");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key: keyof NotificationPreferences, value: boolean | string) => {
    setPreferences((prev) => ({
      ...prev!,
      [key]: value
    }));
    setSuccess(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      await pushSettingsRef.current?.apply();
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences)
      });

      if (!response.ok) throw new Error("Failed to save preferences");

      setSuccess(true);
      showToast("Notification preferences saved", "success");
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save preferences";
      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4">
          <p className="text-red-600">Failed to load notification settings</p>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "" : "min-h-screen bg-[#f3f2ef]"}>
      {!embedded && <Header />}
      <div className={embedded ? "" : "mx-auto grid max-w-[1440px] grid-cols-1 gap-4 px-4 py-5 lg:grid-cols-[260px_minmax(0,1fr)]"}>
        {!embedded && <aside className="hidden self-start rounded-xl border border-shell-border bg-white p-3 lg:block">
          <Link href="/profile" className="mb-3 flex items-center gap-3 rounded-lg px-3 py-3 hover:bg-gray-50">
            {session?.user?.image ? <img src={session.user.image} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-700 font-bold text-white">{(session?.user?.name || 'U').charAt(0).toUpperCase()}</span>}
            <span className="min-w-0"><span className="block truncate font-semibold text-gray-900">{session?.user?.name || 'MXLinkin Member'}</span><span className="block truncate text-xs text-gray-500">{session?.user?.email || ''}</span></span>
          </Link>
          <div className="flex items-center gap-3 rounded-lg bg-blue-50 px-4 py-3 font-semibold text-blue-700"><Bell className="h-5 w-5" />Notifications</div>
        </aside>}
        <main className="min-w-0">
          <div className="mb-3"><h1 className="text-2xl font-bold text-gray-900">Notification Settings</h1><p className="mt-1 text-sm text-gray-600">Control how and when you receive notifications</p></div>
          {error && (
            <div className="mb-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )} {success && (
            <div className="mb-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-600 text-sm">Settings saved successfully!</p>
            </div>
          )}

          <div className="space-y-2">
            {/* Email Notifications */}
            <section className="rounded-lg border border-shell-border bg-white p-4">
              <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-gray-900"><Mail className="h-6 w-6 text-blue-700" />Email Notifications</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailConnectionRequests}
                    onChange={(e) =>
                      handleChange("emailConnectionRequests", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Connection Requests</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailNewMessages}
                    onChange={(e) =>
                      handleChange("emailNewMessages", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">New Messages</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailPostReactions}
                    onChange={(e) =>
                      handleChange("emailPostReactions", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Post Reactions</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailPostComments}
                    onChange={(e) =>
                      handleChange("emailPostComments", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Post Comments</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailJobAlerts}
                    onChange={(e) =>
                      handleChange("emailJobAlerts", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Job Alerts</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailJobApplications}
                    onChange={(e) =>
                      handleChange("emailJobApplications", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Job Applications</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.emailWeeklyDigest}
                    onChange={(e) =>
                      handleChange("emailWeeklyDigest", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Weekly Digest</span>
                </label>
              </div>
            </section>

            {/* In-App Notifications */}
            <section className="rounded-lg border border-shell-border bg-white p-4">
              <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-gray-900"><Monitor className="h-6 w-6 text-blue-700" />In-App Notifications</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.inAppConnectionRequests}
                    onChange={(e) =>
                      handleChange("inAppConnectionRequests", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Connection Requests</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.inAppNewMessages}
                    onChange={(e) =>
                      handleChange("inAppNewMessages", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">New Messages</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.inAppPostReactions}
                    onChange={(e) =>
                      handleChange("inAppPostReactions", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Post Reactions</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.inAppJobAlerts}
                    onChange={(e) =>
                      handleChange("inAppJobAlerts", e.target.checked)
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="ml-3 text-gray-700">Job Alerts</span>
                </label>
              </div>
            </section>

            {/* Push Notifications */}
            <section className="rounded-lg border border-shell-border bg-white p-4">
              <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-gray-900"><Bell className="h-6 w-6 text-blue-700" />Push Notifications</h2>
              <label className="flex items-center mb-4">
                <input
                  type="checkbox"
                  checked={preferences.pushEnabled}
                  onChange={(e) => handleChange("pushEnabled", e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                />
                <span className="ml-3 text-gray-700 font-medium">
                  Enable Push Notifications
                </span>
              </label>
              {preferences.pushEnabled && (
                <div className="ml-6 space-y-3">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={preferences.pushNewMessages}
                      onChange={(e) =>
                        handleChange("pushNewMessages", e.target.checked)
                      }
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span className="ml-3 text-gray-700">New Messages</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={preferences.pushJobAlerts}
                      onChange={(e) =>
                        handleChange("pushJobAlerts", e.target.checked)
                      }
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span className="ml-3 text-gray-700">Job Alerts</span>
                  </label>
                </div>
              )}
            </section>

            {/* Digest Frequency */}
            <section className="rounded-lg border border-shell-border bg-white p-4">
              <h2 className="mb-3 flex items-center gap-3 text-lg font-semibold text-gray-900"><CalendarDays className="h-6 w-6 text-blue-700" />Digest Frequency</h2>
              <select
                value={preferences.digestFrequency}
                onChange={(e) =>
                  handleChange("digestFrequency", e.target.value)
                }
                className="block w-full max-w-xs px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="never">Never</option>
              </select>
            </section>

            {/* Push Notification Settings */}
            <div className="rounded-xl border border-shell-border bg-white p-4 shadow-sm">
              <PushNotificationSettings ref={pushSettingsRef} messages={preferences.pushNewMessages} jobs={preferences.pushJobAlerts} network={preferences.pushNetworkUpdates} learning={preferences.pushLearning} onTypeChange={(type, value) => handleChange(({ messages: 'pushNewMessages', jobs: 'pushJobAlerts', network: 'pushNetworkUpdates', learning: 'pushLearning' } as const)[type], value)} />
            </div>

            {/* Unsubscribe All */}
            <div className="rounded-xl border border-shell-border bg-white p-4 shadow-sm">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferences.unsubscribeFromAll}
                  onChange={(e) =>
                    handleChange("unsubscribeFromAll", e.target.checked)
                  }
                  className="rounded border-gray-300 text-red-600 focus:ring-red-600"
                />
                <span className="ml-3 text-gray-700">
                  Unsubscribe from all notifications
                </span>
              </label>
            </div>

            {/* Save Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-shell-border bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3"><ShieldCheck className="h-6 w-6 text-blue-700" /><div><p className="font-semibold text-gray-900">Notification Settings</p><p className="text-sm text-gray-600">Manage how you receive updates.</p></div></div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2 bg-blue-700 text-white rounded-full font-semibold text-sm hover:bg-blue-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </div>
        </main>

      </div>
    </div>
  );
}
