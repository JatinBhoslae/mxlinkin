const assert = require('node:assert/strict')
const fs = require('node:fs')
const { randomUUID } = require('node:crypto')
const { PrismaClient } = require('@prisma/client')

const target = new URL(process.env.DATABASE_URL)
assert.equal(target.host, '127.0.0.1:55439')
assert.equal(target.username, 'mxqa')
assert.equal(target.pathname, '/postgres')
const database = new PrismaClient()
const reports = []

async function run(id, feature, expected, test) {
  const row = { id, module: 'Database', feature, expected, evidence: 'test-isolated-db.cjs' }
  try {
    await test()
    reports.push({ ...row, actual: 'Verified on isolated PostgreSQL with synthetic records', status: 'PASS', severity: '—' })
  } catch (error) {
    reports.push({ ...row, actual: error.code || error.name, status: 'FAIL', severity: 'High' })
  }
}

async function main() {
  const [identity] = await database.$queryRaw`SELECT current_setting('data_directory') AS dir, current_user AS role, inet_server_port() AS port`
  assert.match(identity.dir, /mxlinkin-qa-pg-[a-f0-9]+$/i)
  assert.equal(identity.role, 'mxqa')
  assert.equal(identity.port, 55439)
  const email = `qa-${randomUUID()}@example.invalid`
  const owner = await database.user.create({ data: { email, name: 'Synthetic QA User' } })
  const accountData = { userId: owner.id, type: 'oauth', provider: 'qa', providerAccountId: randomUUID() }
  await run('DB-IS-01', 'User email uniqueness', 'Duplicate email rejected with Prisma P2002', async () => {
    await assert.rejects(database.user.create({ data: { email, name: 'Duplicate QA User' } }), { code: 'P2002' })
  })
  await run('DB-IS-02', 'Account owner foreign key', 'Account with missing owner rejected with Prisma P2003', async () => {
    await assert.rejects(database.account.create({ data: { ...accountData, userId: randomUUID() } }), { code: 'P2003' })
  })
  await run('DB-IS-03', 'Transaction rollback', 'Throwing after an insert leaves no inserted user', async () => {
    const rollbackEmail = `qa-${randomUUID()}@example.invalid`
    const rollback = new Error('Intentional rollback')
    await assert.rejects(database.$transaction(async transaction => {
      await transaction.user.create({ data: { email: rollbackEmail, name: 'Rollback QA User' } })
      throw rollback
    }), rollback)
    assert.equal(await database.user.count({ where: { email: rollbackEmail } }), 0)
  })
  await run('DB-IS-04', 'Account cascade', 'Deleting a synthetic user removes that user’s linked OAuth account', async () => {
    const linked = await database.account.create({ data: accountData })
    await database.user.delete({ where: { id: owner.id } })
    assert.equal(await database.account.count({ where: { id: linked.id } }), 0)
  })
  fs.writeFileSync('QA_REPORTS/evidence/isolated-db.json', JSON.stringify(reports, null, 2))
  console.log(`Isolated database checks recorded: ${reports.length}`)
}

main().catch(error => { console.error(error.code || error.name); process.exitCode = 1 }).finally(() => database.$disconnect())
