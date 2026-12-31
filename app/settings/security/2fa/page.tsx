"use client";

export const dynamic = 'force-dynamic'

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";

interface TwoFAState {
  enabled: boolean;
  secret?: string;
  qrCode?: string;
  backupCodes?: string[];
  verificationRequired?: boolean;
}

type SmsStep = "idle" | "code-sent" | "enabled";

export default function TwoFactorPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [twoFAState, setTwoFAState] = useState<TwoFAState>({ enabled: false });
  const [loading, setLoading] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [setupStep, setSetupStep] = useState<"idle" | "qr" | "verify" | "complete">("idle");
  const [error, setError] = useState<string | null>(null);
  const [backupCodesVisible, setBackupCodesVisible] = useState(false);

  // SMS 2FA state
  const [smsPhone, setSmsPhone] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [smsStep, setSmsStep] = useState<SmsStep>("idle");
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [smsMessage, setSmsMessage] = useState<string | null>(null);
  const [showDisableSmsModal, setShowDisableSmsModal] = useState(false);
  const [showDisableApp2FAModal, setShowDisableApp2FAModal] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  const handleGenerateQR = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate" })
      });

      const data = await response.json();
      setTwoFAState({
        enabled: false,
        secret: data.secret,
        qrCode: data.qrCode,
        backupCodes: data.backupCodes,
        verificationRequired: true
      });
      setSetupStep("qr");
    } catch (err: any) {
      setError(err.message || "Failed to generate 2FA setup");
    } finally {
      setLoading(false);
    }
  };

  const handleSendSms = async () => {
    if (!smsPhone.trim()) {
      setSmsError("Enter a phone number in E.164 format, e.g. +15551234567");
      return;
    }

    setSmsLoading(true);
    setSmsError(null);
    setSmsMessage(null);
    try {
      const response = await fetch("/api/auth/2fa/sms/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: smsPhone.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to send code");

      setSmsStep("code-sent");
      setSmsMessage("Code sent. Check your phone and enter it below.");
    } catch (err: any) {
      setSmsError(err.message || "Failed to send SMS code");
    } finally {
      setSmsLoading(false);
    }
  };

  const handleVerifySms = async () => {
    if (!smsCode.trim()) {
      setSmsError("Enter the code you received");
      return;
    }

    setSmsLoading(true);
    setSmsError(null);
    setSmsMessage(null);
    try {
      const response = await fetch("/api/auth/2fa/sms/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: smsCode.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Verification failed");

      setSmsEnabled(true);
      setSmsStep("enabled");
      setSmsMessage("SMS 2FA enabled");
    } catch (err: any) {
      setSmsError(err.message || "Failed to verify code");
    } finally {
      setSmsLoading(false);
    }
  };

  const handleDisableSms = async () => {
    setSmsLoading(true);
    setSmsError(null);
    setSmsMessage(null);
    try {
      const response = await fetch("/api/auth/2fa/sms/disable", {
        method: "POST"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to disable");
      setSmsEnabled(false);
      setSmsStep("idle");
      setSmsCode("");
      setSmsMessage("SMS 2FA disabled");
    } catch (err: any) {
      setSmsError(err.message || "Failed to disable SMS 2FA");
    } finally {
      setSmsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!verificationCode.trim()) {
      setError("Please enter a verification code");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          secret: twoFAState.secret,
          token: verificationCode,
          backupCodes: twoFAState.backupCodes
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setTwoFAState({ enabled: true });
      setSetupStep("complete");
    } catch (err: any) {
      setError(err.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disable" })
      });

      const data = await response.json();
      setTwoFAState({ enabled: false });
      setSetupStep("idle");
      setVerificationCode("");
    } catch (err: any) {
      setError(err.message || "Failed to disable 2FA");
    } finally {
      setLoading(false);
    }
  };

  if (status === "loading") {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-12">
      <div className="max-w-2xl mx-auto bg-white rounded border border-gray-200 p-8">
        <h1 className="text-3xl font-semibold text-gray-900 mb-8">
          Two-Factor Authentication
        </h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{error}</p>
          </div>
        )} {setupStep === "idle" && (
          <div className="space-y-6">
            <p className="text-gray-600">
              Two-factor authentication adds an extra layer of security to your
              account. Once enabled, you'll need to provide a code from an'
              authenticator app in addition to your password when signing in.
            </p>

            {twoFAState.enabled ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-700 font-semibold mb-4">
                  ✓ Two-factor authentication is enabled
                </p>
                <button
                  onClick={() => setShowDisableApp2FAModal(true)}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400"
                >
                  Disable 2FA
                </button>
              </div>
            ) : (
              <button
                onClick={handleGenerateQR}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-blue-700 text-white rounded-full font-semibold text-sm hover:bg-blue-800 disabled:bg-gray-400"
              >
                {loading ? "Setting up..." : "Enable 2FA"}
              </button>
            )}
          </div>
        )} {setupStep === "qr" && twoFAState.qrCode && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Step 1: Scan QR Code
              </h2>
              <p className="text-gray-600 mb-4">
                Use an authenticator app like Google Authenticator, Microsoft Authenticator, or Authy to scan this QR code:
              </p>
              <div className="flex justify-center mb-6">
                <img
                  src={twoFAState.qrCode}
                  alt="2FA QR Code"
                  className="w-64 h-64 border border-gray-300 p-2"
                />
              </div>
              <p className="text-sm text-gray-500 mb-4">
                Or enter this code manually: <code className="font-mono bg-gray-100 px-2 py-1 rounded">{twoFAState.secret}</code>
              </p>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Step 2: Verify Code
              </h2>
              <input
                type="text"
                maxLength={6}
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))}
                className="w-full px-4 py-2 text-2xl tracking-widest text-center border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-sm text-gray-500 mt-2">
                Enter the 6-digit code from your authenticator app
              </p>
            </div>

            <button
              onClick={handleVerify}
              disabled={loading || verificationCode.length !== 6}
              className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? "Verifying..." : "Verify & Enable"}
            </button>
          </div>
        )} {setupStep === "complete" && twoFAState.backupCodes && (
          <div className="space-y-6">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-700 font-semibold mb-2">
                ✓ 2FA has been successfully enabled!
              </p>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Backup Codes
              </h2>
              <p className="text-gray-600 mb-4">
                Save these backup codes in a safe place. You can use them to access your account if you lose access to your authenticator app.
              </p>

              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                  {twoFAState.backupCodes.map((code) => (
                    <div
                      key={code}
                      className={`p-2 bg-white border border-gray-200 rounded ${
                        backupCodesVisible ? "" : "blur-sm"
                      }`}
                    >
                      {code}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setBackupCodesVisible(!backupCodesVisible)}
                className="mt-4 px-4 py-2 text-sm text-blue-600 hover:text-blue-700 underline"
              >
                {backupCodesVisible ? "Hide" : "Show"} Backup Codes
              </button>
            </div>

            <button
              onClick={() => {
                setSetupStep("idle");
                setVerificationCode("");
              }}
              className="w-full py-3 px-4 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700"
            >
              Done
            </button>
          </div>
        )}

        <div className="mt-12 pt-8 border-t border-gray-200 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">SMS Two-Factor</h2>
              <p className="text-gray-600 text-sm">
                Receive a 6-digit code by SMS as a second factor.
              </p>
            </div>
            {smsEnabled && (
              <span className="text-green-600 text-sm font-semibold">Enabled</span>
            )}
          </div>

          {smsError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {smsError}
            </div>
          )} {smsMessage && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              {smsMessage}
            </div>
          )}

          <div className="space-y-4">
            <label className="block text-sm font-semibold text-gray-800">Phone number</label>
            <input
              type="tel"
              placeholder="+15551234567"
              value={smsPhone}
              onChange={(e) => setSmsPhone(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleSendSms}
                disabled={smsLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400"
              >
                {smsLoading ? "Sending..." : "Send Code"}
              </button>

              {smsEnabled && (
                <button
                  onClick={() => setShowDisableSmsModal(true)}
                  disabled={smsLoading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:bg-gray-400"
                >
                  Disable SMS 2FA
                </button>
              )}
            </div>

            {(smsStep === "code-sent" || smsStep === "enabled") && (
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-gray-800">Verification code</label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={smsCode}
                  onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  onClick={handleVerifySms}
                  disabled={smsLoading || smsCode.length !== 6}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400"
                >
                  {smsLoading ? "Verifying..." : "Verify Code"}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Recommended Authenticator Apps
          </h3>
          <ul className="space-y-2 text-gray-600">
            <li>• Google Authenticator</li>
            <li>• Microsoft Authenticator</li>
            <li>• Authy</li>
            <li>• 1Password</li>
            <li>• LastPass Authenticator</li>
          </ul>
        </div>
      </div>

      <Modal
        isOpen={showDisableApp2FAModal}
        onClose={() => setShowDisableApp2FAModal(false)}
        title="Disable authenticator 2FA?"
      >
        <p className="text-sm text-gray-600 mb-6">
          You will no longer be prompted for codes from your authenticator app.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowDisableApp2FAModal(false)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Keep Enabled
          </button>
          <button
            onClick={async () => {
              setShowDisableApp2FAModal(false);
              await handleDisable();
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Disable 2FA
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={showDisableSmsModal}
        onClose={() => setShowDisableSmsModal(false)}
        title="Disable SMS 2FA?"
      >
        <p className="text-sm text-gray-600 mb-6">
          You will stop receiving login verification codes by text message.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowDisableSmsModal(false)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Keep Enabled
          </button>
          <button
            onClick={async () => {
              setShowDisableSmsModal(false);
              await handleDisableSms();
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Disable SMS 2FA
          </button>
        </div>
      </Modal>
    </div>
  );
}
