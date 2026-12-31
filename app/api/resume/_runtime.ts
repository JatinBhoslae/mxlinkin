import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { prisma } from '@/lib/db'
import type { ResumeDraft, ResumeOriginalFile } from '@/lib/resume-builder'

const legacyFile = join(process.cwd(), '.runtime', 'generated-resumes.json')
const uuidPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

async function importLegacyDrafts(userId: string) {
  let legacy: ResumeDraft[]
  try {
    const parsed: unknown = JSON.parse(await readFile(legacyFile, 'utf8'))
    if (!Array.isArray(parsed)) return
    legacy = parsed
  } catch (error) {
    if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === 'ENOENT') return
    throw error
  }

  for (const draft of legacy) {
    if (draft?.userId !== userId || typeof draft.id !== 'string' || !uuidPattern.test(draft.id) || !Array.isArray(draft.sections)) continue
    const updatedAt = new Date(draft.updatedAt)
    await prisma.$executeRaw`
      INSERT INTO "ResumeDraft" ("id", "userId", "data", "updatedAt")
      VALUES (${draft.id}::uuid, ${userId}::uuid, ${JSON.stringify(draft)}::jsonb, ${Number.isNaN(updatedAt.getTime()) ? new Date() : updatedAt})
      ON CONFLICT ("id") DO NOTHING
    `
  }
}

export async function listResumes(userId: string) {
  await importLegacyDrafts(userId)
  const rows = await prisma.$queryRaw<{ data: ResumeDraft }[]>`
    SELECT "data" FROM "ResumeDraft" WHERE "userId" = ${userId}::uuid AND "deletedAt" IS NULL ORDER BY "updatedAt" DESC
  `
  return rows.map(row => row.data)
}

export async function getResume(userId: string, id: string) {
  if (!uuidPattern.test(id)) return null
  await importLegacyDrafts(userId)
  const [row] = await prisma.$queryRaw<{ data: ResumeDraft }[]>`
    SELECT "data" FROM "ResumeDraft" WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid AND "deletedAt" IS NULL
  `
  return row?.data ?? null
}

export async function insertResume(draft: ResumeDraft, originalContent?: Uint8Array) {
  await prisma.$executeRaw`
    INSERT INTO "ResumeDraft" ("id", "userId", "data", "updatedAt", "originalContent")
    VALUES (${draft.id}::uuid, ${draft.userId}::uuid, ${JSON.stringify(draft)}::jsonb, ${new Date(draft.updatedAt)}, ${originalContent ?? null})
  `
  return draft
}

export async function getResumeOriginal(userId: string, id: string) {
  if (!uuidPattern.test(id)) return null
  const [row] = await prisma.$queryRaw<{ file: ResumeOriginalFile | null; bytes: Uint8Array | null }[]>`
    SELECT "data"->'originalFile' AS "file", "originalContent" AS "bytes"
    FROM "ResumeDraft" WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid AND "deletedAt" IS NULL
  `
  return row?.file && row.bytes ? { file: row.file, bytes: row.bytes } : null
}

export async function changeResume(userId: string, id: string, change: (draft: ResumeDraft) => boolean | void) {
  if (!uuidPattern.test(id)) return null
  await importLegacyDrafts(userId)
  return prisma.$transaction(async tx => {
    const [row] = await tx.$queryRaw<{ data: ResumeDraft }[]>`
      SELECT "data" FROM "ResumeDraft" WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid AND "deletedAt" IS NULL FOR UPDATE
    `
    if (!row || change(row.data) === false) return null
    const draft = row.data
    draft.updatedAt = new Date().toISOString()
    await tx.$executeRaw`
      UPDATE "ResumeDraft" SET "data" = ${JSON.stringify(draft)}::jsonb, "updatedAt" = ${new Date(draft.updatedAt)}
      WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid
    `
    return draft
  })
}

export async function removeResume(userId: string, id: string) {
  if (!uuidPattern.test(id)) return false
  await importLegacyDrafts(userId)
  const deleted = await prisma.$executeRaw`
    UPDATE "ResumeDraft" SET "deletedAt" = CURRENT_TIMESTAMP, "data" = '{}'::jsonb, "originalContent" = NULL
    WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid AND "deletedAt" IS NULL
  `
  return deleted === 1
}
