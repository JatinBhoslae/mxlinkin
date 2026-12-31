const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')
const ts = require('typescript')
const { PrismaClient } = require('@prisma/client')

const db = new PrismaClient({ datasourceUrl: 'postgresql://mxqa@127.0.0.1:55439/postgres?schema=public' })
const rows = []
const loaded = new Map()
let identity

function load(file) {
  const absolute = path.resolve(file)
  if (loaded.has(absolute)) return loaded.get(absolute)
  const localRequire = createRequire(absolute)
  const localModule = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  new Function('require', 'module', 'exports', source)(name => {
    if (name === '@/lib/api-auth') return { auth: async () => identity ? { user: { id: identity } } : null }
    if (name === '@/lib/db' || name === '@/lib/prisma') return { prisma: db }
    if (name.startsWith('@/')) return load(name.slice(2) + '.ts')
    if (name.startsWith('.')) return load(path.resolve(path.dirname(absolute), name + '.ts'))
    return localRequire(name)
  }, localModule, localModule.exports)
  loaded.set(absolute, localModule.exports)
  return localModule.exports
}

async function check(id, feature, expected, execute) {
  const row = { id: 'HANDLER-' + id, module: 'API', feature, expected, evidence: 'test-route-handlers.cjs (real isolated PostgreSQL, injected identity)' }
  try {
    const result = await execute()
    rows.push({ ...row, actual: result.actual, status: result.ok ? 'PASS' : 'FAIL', severity: result.ok ? '—' : 'Medium' })
  } catch (error) {
    rows.push({ ...row, actual: error.code || error.name, status: 'FAIL', severity: 'Medium' })
  }
}

const status = async (response, expected) => {
  const reply = await response
  return { ok: reply.status === expected, actual: 'HTTP ' + reply.status }
}

async function main() {
  const [target] = await db.$queryRaw`SELECT current_setting('data_directory') AS dir, current_user AS role, inet_server_port() AS port`
  assert.match(target.dir, /mxlinkin-qa-pg-[a-f0-9]+$/i)
  assert.equal(target.role, 'mxqa')
  assert.equal(target.port, 55439)
  const users = await Promise.all([1, 2].map(() => db.user.create({ data: { email: `${randomUUID()}@example.invalid`, name: 'Synthetic QA User' } })))
  const [owner, other] = users
  const resumeId = randomUUID()
  const now = new Date()
  const draftData = { id: resumeId, userId: owner.id, sections: [], title: 'QA draft', templateId: 'default-template', updatedAt: now.toISOString() }
  await db.$executeRaw`INSERT INTO "ResumeDraft" ("id", "userId", "data", "updatedAt") VALUES (${resumeId}::uuid, ${owner.id}::uuid, ${JSON.stringify(draftData)}::jsonb, ${now})`
  const streamId = randomUUID()
  const recording = await db.recording.create({ data: { streamId, streamType: 'broadcast', title: 'QA recording', url: '/qa-fixture', fileSize: 1, uploadedBy: owner.id } })
  const draft = load('app/api/resume/generated/[resumeId]/route.ts')
  const recordings = load('app/api/recordings/route.ts')
  const context = { params: Promise.resolve({ resumeId }) }
  const request = (route, method = 'GET', body) => new Request('http://localhost' + route, { method, body })
  const item = '/api/resume/generated/' + resumeId
  await check('01', 'Anonymous resume access', 'HTTP 401', () => status(draft.GET(request(item), context), 401))
  identity = owner.id
  await check('02', 'Owner reads resume', 'HTTP 200', () => status(draft.GET(request(item), context), 200))
  await check('03', 'Empty resume update', 'HTTP 400', () => status(draft.PATCH(request(item, 'PATCH', '{}'), context), 400))
  identity = other.id
  await check('04', 'Other user reads resume', 'HTTP 404', () => status(draft.GET(request(item), context), 404))
  await check('05', 'Other user deletes resume', 'HTTP 404', () => status(draft.DELETE(request(item, 'DELETE'), context), 404))
  await check('06', 'Other user lists isolated broadcast recording', 'HTTP 200 with zero private recordings', async () => {
    const response = await recordings.GET(request('/api/recordings?streamId=' + streamId))
    const result = await response.json()
    return { ok: response.status === 200 && result.recordings.length === 0, actual: `HTTP ${response.status}, ${result.recordings?.length ?? 'unknown'} records` }
  })
  identity = owner.id
  await check('07', 'Owner lists isolated broadcast recording', 'HTTP 200 with their recording', async () => {
    const response = await recordings.GET(request('/api/recordings?streamId=' + streamId))
    const result = await response.json()
    return { ok: response.status === 200 && result.recordings?.[0]?.id === recording.id, actual: `HTTP ${response.status}, ${result.recordings?.length ?? 'unknown'} records` }
  })
  await check('08', 'Recordings filter with malformed UUID', 'HTTP 400', () => status(recordings.GET(request('/api/recordings?streamId=invalid')), 400))
  await check('09', 'Owner deletes synthetic resume', 'HTTP 200 then HTTP 404', async () => {
    const removed = await draft.DELETE(request(item, 'DELETE'), context)
    const missing = await draft.GET(request(item), context)
    return { ok: removed.status === 200 && missing.status === 404, actual: `HTTP ${removed.status} then ${missing.status}` }
  })
}

main().catch(error => {
  rows.push({ id: 'HANDLER-ENV', module: 'API', feature: 'Isolated route handler fixture startup', expected: 'Database fixtures and application handlers load', actual: error.code || error.name, status: 'BLOCKED', severity: '—', evidence: 'test-route-handlers.cjs' })
}).finally(async () => {
  await db.$disconnect()
  fs.writeFileSync('QA_REPORTS/evidence/handlers-isolated.json', JSON.stringify(rows, null, 2))
  console.log(`Recorded ${rows.length} isolated handler cases.`)
})
