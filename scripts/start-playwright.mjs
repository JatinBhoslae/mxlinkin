import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { parseEnv } from 'node:util'
import verifyTestDatabase from './jest-database-setup.mjs'

const require = createRequire(import.meta.url)

async function main() {
  await verifyTestDatabase()
  const database = process.env.DATABASE_URL
  for (const file of ['.env', '.env.local', '.env.development', '.env.development.local']) {
    if (existsSync(file)) {
      for (const key of Object.keys(parseEnv(readFileSync(file, 'utf8')))) process.env[key] = ''
    }
  }
  const port = Number(process.argv[2])
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === 3069) {
    throw new Error('Invalid QA server port.')
  }
  const env = {
    ...process.env,
    DATABASE_URL: database,
    AUTH_SECRET: randomBytes(32).toString('hex'),
    NEXTAUTH_SECRET: '',
    AUTH_URL: `http://localhost:${port}`,
    NEXTAUTH_URL: `http://localhost:${port}`,
    AUTH_TRUST_HOST: 'true',
    SMTP_ENABLED: 'false',
    SENDGRID_API_KEY: '',
    DEMO_MODE: 'false',
    NEXT_PUBLIC_DEMO_MODE: 'false',
    MXLINKIN_QA_RUNTIME: '1',
    NEXT_TELEMETRY_DISABLED: '1',
  }
  const server = spawn(process.execPath, [
    require.resolve('next/dist/bin/next'), 'dev', '--webpack', '--port', String(port), '--hostname', '127.0.0.1',
  ], { env, stdio: 'inherit' })
  server.on('exit', code => { process.exitCode = code ?? 1 })
  server.on('error', () => { process.exitCode = 1 })
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal))
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
