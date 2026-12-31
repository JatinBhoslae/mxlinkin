import { S3Client } from "@aws-sdk/client-s3";
import { StorageConfig, loadStorageConfig } from "./config";

export type StorageContext =
  | { enabled: false }
  | { enabled: true; config: ResolvedStorageConfig; client: S3Client };

type ResolvedStorageConfig = StorageConfig & {
  enabled: true;
  bucket: string;
  region: string;
  accessKey: string;
  secretKey: string;
};

function validateConfig(config: StorageConfig): ResolvedStorageConfig {
  if (!config.enabled) {
    throw new Error("Storage is disabled");
  }

  const requiredEntries: Array<[keyof StorageConfig, string | undefined]> = [
    ["bucket", config.bucket],
    ["region", config.region],
    ["accessKey", config.accessKey],
    ["secretKey", config.secretKey],
  ];

  const missing = requiredEntries
    .filter(([, value]) => !value || value.trim().length === 0)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(`Missing storage env vars: ${missing.join(",")}`);
  }

  return {
    ...config,
    enabled: true,
    bucket: config.bucket!,
    region: config.region!,
    accessKey: config.accessKey!,
    secretKey: config.secretKey!,
  };
}

export function getStorage(): StorageContext {
  const config = loadStorageConfig();

  if (!config.enabled) {
    return { enabled: false };
  }

  const resolved = validateConfig(config);

  const client = new S3Client({
    region: resolved.region,
    endpoint: resolved.endpoint,
    forcePathStyle: Boolean(resolved.endpoint),
    credentials: {
      accessKeyId: resolved.accessKey,
      secretAccessKey: resolved.secretKey,
    },
  });

  return { enabled: true, config: resolved, client };
}
