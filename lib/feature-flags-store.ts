import fs from "node:fs";
import path from "node:path";

type StoredFeatureFlags = {
  redis?: { enabled?: boolean };
  email?: { enabled?: boolean; provider?: string };
  liveStreaming?: { enabled?: boolean };
  contactsImport?: { enabled?: boolean; supportedProviders?: string[] };
  webrtcTurn?: { enabled?: boolean; stunServers?: string[] };
  videoProcessing?: { enabled?: boolean; maxFileSizeMB?: number; acceptedFormats?: string[] };
  calls?: { enabled?: boolean; premiumOnly?: boolean };
};

export type StoredFeatureFlagsWithCalls = StoredFeatureFlags;

const FLAGS_DIR = path.join(process.cwd(), ".runtime");
const FLAGS_FILE = path.join(FLAGS_DIR, "feature-flags.json");

function safeParse(content: string): StoredFeatureFlags {
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readFeatureFlagsOverridesSync(): StoredFeatureFlags {
  if (typeof window !== "undefined") return {};

  try {
    if (!fs.existsSync(FLAGS_FILE)) return {};
    const content = fs.readFileSync(FLAGS_FILE, "utf-8");
    return safeParse(content);
  } catch {
    return {};
  }
}

export async function saveFeatureFlagsOverrides(flags: StoredFeatureFlags): Promise<void> {
  await fs.promises.mkdir(FLAGS_DIR, { recursive: true });
  await fs.promises.writeFile(FLAGS_FILE, JSON.stringify(flags, null, 2), "utf-8");
}
