export type StorageConfig = {
  enabled: boolean;
  endpoint?: string;
  bucket?: string;
  region?: string;
  accessKey?: string;
  secretKey?: string;
};

export function loadStorageConfig(): StorageConfig {
  const enabled = process.env.S3_ENABLED?.toLowerCase() === "true";
  return {
    enabled,
    endpoint: process.env.S3_ENDPOINT,
    bucket: process.env.S3_BUCKET,
    region: process.env.S3_REGION,
    accessKey: process.env.S3_ACCESS_KEY,
    secretKey: process.env.S3_SECRET_KEY,
  };
}
