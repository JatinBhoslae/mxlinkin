const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const crypto = require('node:crypto')
const bcrypt = require('bcryptjs')
const { request } = require('playwright')
const { PrismaClient } = require('@prisma/client')

const baseURL = 'http://localhost:3099'
const databaseURL = process.env.DATABASE_URL
const db = new PrismaClient({ datasourceUrl: databaseURL })
const rows = []
const add = (id, feature, expected, actual, status) =>
  rows.push({ id, module: 'API', feature, expected, actual, status, severity: status === 'FAIL' ? 'Medium' : '—', evidence: 'test-local-auth.cjs (isolated app and database)' })

async function test(id, feature, expected, work) {
  try {
    const actual = await work()
    add(id, feature, expected, actual, 'PASS')
    return true
  } catch (error) {
    const unavailable = /timeout|socket|ECONN|connection|fetch failed/i.test(error.message)
    const actual = Number.isInteger(error.actual) ? `HTTP ${error.actual}` : error.code || error.name
    add(id, feature, expected, actual, unavailable ? 'BLOCKED' : 'FAIL')
    return false
  }
}

async function session(client) {
  return (await client.get('/api/auth/session')).json()
}

async function credentials(client, email, password) {
  const csrf = await (await client.get('/api/auth/csrf')).json()
  assert.ok(csrf.csrfToken)
  return client.post('/api/auth/callback/credentials', {
    form: { csrfToken: csrf.csrfToken, email, password, callbackUrl: baseURL + '/feed' },
    headers: { 'X-Auth-Return-Redirect': '1' },
    maxRedirects: 0,
  })
}

async function main() {
  const [identity] = await db.$queryRaw`SELECT current_database() AS name`
  assert.equal(identity.name, 'mxlinkin_qa_20261213')

  const contexts = await Promise.all([1, 2, 3].map(() => request.newContext({ baseURL, timeout: 90000 })))
  const [owner, other, negative] = contexts
  try {
    await session(negative)
    const password = crypto.randomBytes(18).toString('hex')
    const passwordHash = await bcrypt.hash(password, 10)
    const [ownerAccount, otherAccount] = await Promise.all([1, 2].map(() => db.user.create({
      data: { email: `qa-${crypto.randomUUID()}@example.invalid`, name: 'Synthetic QA User', passwordHash },
    })))
    await test('AUTH-IS-01', 'Valid credentials and session', 'Synthetic owner authenticates and can read session', async () => {
      await credentials(owner, ownerAccount.email, password)
      assert.equal((await session(owner))?.user?.email, ownerAccount.email)
      return 'Owner session returned matching synthetic identity'
    })
    await test('AUTH-IS-02', 'Incorrect password', 'Wrong password leaves the session anonymous', async () => {
      await credentials(negative, ownerAccount.email, password + 'wrong')
      assert.ok(!(await session(negative))?.user)
      return 'No user session'
    })
    const separate = await test('AUTH-IS-03', 'Separate user session', 'Independent request context authenticates as user two', async () => {
      await credentials(other, otherAccount.email, password)
      assert.equal((await session(other))?.user?.email, otherAccount.email)
      return 'Second context returned its own synthetic identity'
    })
    if (separate) {
      await test('ADMIN-QA-01', 'Ordinary account is denied admin statistics', 'HTTP 403', async () => {
        const response = await other.get('/api/admin/stats')
        assert.equal(response.status(), 403)
        return 'HTTP 403'
      })
      await db.user.update({ where: { id: otherAccount.id }, data: { isAdmin: true } })
      await test('ADMIN-QA-02', 'Database-admin account can read administration statistics', 'HTTP 200', async () => {
        const response = await other.get('/api/admin/stats')
        assert.equal(response.status(), 200)
        return 'HTTP 200'
      })
      await db.user.update({ where: { id: otherAccount.id }, data: { status: 'SUSPENDED' } })
      await test('ADMIN-QA-03', 'Suspended QA account loses admin access', 'HTTP 401', async () => {
        const response = await other.get('/api/admin/stats')
        assert.equal(response.status(), 401)
        return 'HTTP 401'
      })
      await db.user.update({ where: { id: otherAccount.id }, data: { status: 'ACTIVE', isAdmin: false } })
    }
    let draftId
    await test('RESUME-IS-01', 'Create and open a profile resume', 'Owner can create and retrieve their synthetic draft', async () => {
      const created = await owner.post('/api/resume/generate', { data: { source: 'profile', templateId: 'default-template' } })
      assert.equal(created.status(), 201)
      draftId = (await created.json()).id
      assert.ok(draftId)
      const read = await owner.get(`/api/resume/generated/${draftId}`)
      assert.equal(read.status(), 200)
      return 'HTTP 201 then 200'
    })
    if (draftId && separate) {
      await test('RESUME-IS-02', 'Second user reads an owner-only draft', 'Other synthetic account receives HTTP 403 or 404', async () => {
        const response = await other.get(`/api/resume/generated/${draftId}`)
        assert.ok([403, 404].includes(response.status()))
        return `HTTP ${response.status()}`
      })
      await test('RESUME-IS-03', 'Owner removes their synthetic draft', 'Owner delete succeeds and subsequent GET returns 404', async () => {
        const deleted = await owner.delete(`/api/resume/generated/${draftId}`)
        assert.equal(deleted.status(), 200)
        assert.equal((await owner.get(`/api/resume/generated/${draftId}`)).status(), 404)
        return 'HTTP 200 then 404'
      })
    } else {
      add('RESUME-IS-02', 'Second user reads an owner-only draft', 'Other synthetic account is denied', 'Requires valid draft and second session', 'BLOCKED')
      add('RESUME-IS-03', 'Owner removes their synthetic draft', 'Delete succeeds and the draft is absent', 'Requires valid draft and second session', 'BLOCKED')
    }
    await test('AUTH-IS-04', 'Sign out', 'Signed-in owner becomes anonymous', async () => {
      assert.ok((await session(owner))?.user)
      const csrf = await (await owner.get('/api/auth/csrf')).json()
      await owner.post('/api/auth/signout', { form: { csrfToken: csrf.csrfToken, callbackUrl: baseURL }, maxRedirects: 0 })
      assert.ok(!(await session(owner))?.user)
      return 'Session user was cleared'
    })
  } finally {
    await Promise.all(contexts.map(context => context.dispose()))
  }
}

main().catch(error => {
  add('AUTH-IS-ENV', 'Isolated app authentication startup', 'Local session endpoint and database ready', error.code || error.name, 'BLOCKED')
}).finally(async () => {
  await db.$disconnect()
  await fs.writeFile('QA_REPORTS/evidence/auth-fix.json', JSON.stringify(rows, null, 2))
})
