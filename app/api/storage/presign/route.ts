export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { randomUUID } from "crypto";
import { NextRequest } from "next/server";

import { getStorage } from "@/lib/storage";

type PresignBody = {
  filename?: string;
  contentType?: string;
  folder?: string;
};

const DEFAULT_FOLDER = "uploads";
const DEFAULT_MAX_SIZE = 10 * 1024 * 1024; // 10MB
const DEFAULT_EXPIRES = 600; // seconds

function sanitizeFilename(name: string): string {
  return name.replace(/[^A-Za-z0-9_.-]/g, "_");
}

function sanitizeFolder(folder?: string): string {
  if (!folder) return DEFAULT_FOLDER;
  const trimmed = folder.trim().replace(/^\/+|\/+$/g, "");
  return trimmed.length > 0 ? trimmed : DEFAULT_FOLDER;
}

export async function POST(req: NextRequest) {
  let storage;
  try {
    storage = getStorage();
  } catch (error: unknown) {
    console.error("Storage configuration error", error);
    return Response.json({ error: "Storage misconfigured"},
  { status: 500 });
  }

  if (!storage.enabled) {
    return Response.json({ error: "Object storage is disabled"},
  { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as PresignBody;
  const filename = body.filename?.trim();
  const contentType = body.contentType?.trim() || "application/octet-stream";
  const folder = sanitizeFolder(body.folder);

  if (!filename) {
    return Response.json({ error: "filename is required"},
  { status: 400 });
  }

  const key = `${folder}/${randomUUID()}-${sanitizeFilename(filename)}`;

  try {
    const presigned = await createPresignedPost(storage.client, {
      Bucket: storage.config.bucket,
      Key: key,
      Fields: {
        "Content-Type": contentType
      },
      Conditions: [
        ["content-length-range", 1, DEFAULT_MAX_SIZE],
        ["starts-with", "$Content-Type", ""],
        ["starts-with", "$key", `${folder}/`],
      ],
      Expires: DEFAULT_EXPIRES
    });

    return Response.json({
      ...presigned,
      key,
      bucket: storage.config.bucket,
      expiresIn: DEFAULT_EXPIRES,
      maxSize: DEFAULT_MAX_SIZE
    });
  } catch (error: unknown) {
    console.error("Failed to create presigned POST", error);
    return Response.json({ error: "Failed to create presigned POST"},
  { status: 500 });
  }
}
