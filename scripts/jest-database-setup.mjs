import { PrismaClient } from '@prisma/client'

export default async function verifyTestDatabase() {
  const configured = process.env.MXLINKIN_TEST_DATABASE_URL
  if (!configured) throw new Error('Set MXLINKIN_TEST_DATABASE_URL to a dedicated local QA database.')

  let target
  try {
    target = new URL(configured)
  } catch {
    throw new Error('MXLINKIN_TEST_DATABASE_URL is not a valid URL.')
  }
  const name = target.pathname.slice(1)
  if (!['postgresql:', 'postgres:'].includes(target.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
      !/^mxlinkin_qa_[a-z0-9_]+$/.test(name) ||
      [...target.searchParams.keys()].some(key => !['schema', 'sslmode'].includes(key))) {
    throw new Error('Tests require a loopback PostgreSQL database named mxlinkin_qa_* with no connection overrides.')
  }
  const database = new PrismaClient({ datasourceUrl: target.href })
  try {
    const [identity] = await database.$queryRaw`SELECT current_database() AS name`
    if (identity.name !== name) throw new Error('Unexpected database identity.')
  } catch {
    throw new Error('Unable to verify the dedicated QA database.')
  } finally {
    await database.$disconnect()
  }
  process.env.DATABASE_URL = target.href
}
