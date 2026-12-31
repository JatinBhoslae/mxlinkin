import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import crypto from "crypto";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

// Magic bytes for file signature validation
const FILE_SIGNATURES = {
  'image/jpeg': [
    { offset: 0, bytes: [0xFF, 0xD8, 0xFF, 0xE0], mask: [0xFF, 0xFF, 0xFF, 0xF0] },
    { offset: 0, bytes: [0xFF, 0xD8, 0xFF, 0xE1], mask: [0xFF, 0xFF, 0xFF, 0xF0] },
    { offset: 0, bytes: [0xFF, 0xD8, 0xFF, 0xDB], mask: [0xFF, 0xFF, 0xFF, 0xF0] },
    { offset: 0, bytes: [0xFF, 0xD8, 0xFF, 0xEE], mask: [0xFF, 0xFF, 0xFF, 0xF0] },
  ],
  'image/png': [
    { offset: 0, bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], mask: null },
  ],
  'image/gif': [
    { offset: 0, bytes: [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], mask: null }, // GIF87a
    { offset: 0, bytes: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], mask: null }, // GIF89a
  ],
  'image/webp': [
    { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46], mask: null }, // RIFF
    { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50], mask: null }, // WEBP
  ],
  'video/mp4': [
    { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70], mask: null }, // ftyp
    { offset: 4, bytes: [0x6D, 0x6F, 0x6F, 0x76], mask: null }, // mmet/moov
  ],
  'video/webm': [
    { offset: 0, bytes: [0x1A, 0x45, 0xDF, 0xA3], mask: null }, // EBML
  ],
  'video/quicktime': [
    { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70], mask: null },
    { offset: 4, bytes: [0x6D, 0x6F, 0x6F, 0x76], mask: null },
  ],
  'application/pdf': [
    { offset: 0, bytes: [0x25, 0x50, 0x44, 0x46], mask: null }, // %PDF
  ],
};

// Dangerous patterns to detect in file content
const DANGEROUS_PATTERNS = [
  /<\?php/i,
  /<script/i,
  /^#!/m,
  /exec\s*\(/i,
  /system\s*\(/i,
  /passthru\s*\(/i,
  /shell_exec/i,
  /eval\s*\(/i,
  /base64_decode/i,
  /<!DOCTYPE\s+html/i,
  /<html/i,
];

function validateFileSignature(buffer: Buffer, mimeType: string): boolean {
  const signatures = FILE_SIGNATURES[mimeType as keyof typeof FILE_SIGNATURES];
  if (!signatures) return true; // Unknown type, skip validation

  for (const sig of signatures) {
    const offset = sig.offset || 0
    const bytes = sig.bytes
    const mask = sig.mask

    let match = true
    for (let i = 0; i < bytes.length; i++) {
      const actual = buffer[offset + i]
      const expected = bytes[i]
      const maskByte = mask ? mask[i] : 0xFF
      if ((actual & maskByte) !== (expected & maskByte)) {
        match = false
        break
      }
    }
    if (match) return true
  }
  return false
}

function detectExecutableCode(buffer: Buffer): boolean {
  // Check first 1KB for dangerous patterns
  const sample = buffer.slice(0, 1024)
  const textContent = sample.toString('utf8', 0, Math.min(sample.length, 500))

  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(textContent)) {
      return true
    }
  }
  return false
}

// POST /api/upload - Upload a file
// QA remediation (POST): authenticated upload and allowed file checks.
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string; // 'image', 'video', 'document'

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 });
    }

    // Validate file type
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_DOCUMENT_TYPES,
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type" },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds 10MB limit" },
        { status: 400 }
      );
    }

    // Read file content for validation
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate file signature (magic bytes)
    if (!validateFileSignature(buffer, file.type)) {
      return NextResponse.json(
        { error: "Invalid file signature - file content does not match declared type" },
        { status: 400 }
      );
    }

    // Detect executable code in file content
    if (detectExecutableCode(buffer)) {
      return NextResponse.json(
        { error: "File contains potentially dangerous content" },
        { status: 400 }
      );
    }

    // Generate secure unique filename using crypto.randomUUID()
    const timestamp = Date.now();
    const secureRandom = crypto.randomUUID();
    const fileExtension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' } as Record<string, string>)[file.type] || (file.name.split(".").pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filename = `${timestamp}-${secureRandom}.${fileExtension}`;

    // Determine upload directory based on type
    let uploadDir = "";
    let fileType = "";

    if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
      uploadDir = "images";
      fileType = "image";
    } else if (ALLOWED_VIDEO_TYPES.includes(file.type)) {
      uploadDir = "videos";
      fileType = "video";
    } else if (ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
      uploadDir = "documents";
      fileType = "document";
    }

    // Create upload directory if it doesn't exist
    const uploadPath = join(process.cwd(), "public", "uploads", uploadDir);
    if (!existsSync(uploadPath)) {
      await mkdir(uploadPath, { recursive: true });
    }

    // Save file to disk (buffer already read and validated above)
    const filepath = join(uploadPath, filename);
    await writeFile(filepath, buffer);

    // Generate public URL
    const url = `/uploads/${uploadDir}/${filename}`;

    // Store file metadata in database
    const uploadRecord = await prisma.upload.create({
      data: {
        userId: session.user.id,
        filename: file.name,
        filepath: url,
        fileType,
        mimeType: file.type,
        size: file.size
      }
    });

    return NextResponse.json({
      success: true,
      upload: uploadRecord,
      url
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/upload - Get user's uploads
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // filter by type
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: any = {
      userId: session.user.id
    };

    if (type) {
      where.fileType = type;
    }

    const [uploads, total] = await Promise.all([
      prisma.upload.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.upload.count({ where })
    ]);

    return NextResponse.json({
      uploads,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching uploads:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
