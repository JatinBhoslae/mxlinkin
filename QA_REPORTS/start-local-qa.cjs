const fs = require('node:fs')
const path = require('node:path')
const { createServer } = require('node:http')
const { randomBytes } = require('node:crypto')
const { parseEnv } = require('node:util')

// Override external configuration for this audit process only.
const workspaceEnv = path.resolve(__dirname, '..', '.env')
if (fs.existsSync(workspaceEnv)) {
  for (const name of Object.keys(parseEnv(fs.readFileSync(workspaceEnv, 'utf8')))) process.env[name] = ''
}
Object.assign(process.env, {
  DATABASE_URL: 'postgresql://mxqa@127.0.0.1:55439/postgres?schema=public',
  AUTH_SECRET: randomBytes(32).toString('hex'),
  AUTH_URL: 'http://localhost:3099',
  AUTH_TRUST_HOST: 'true',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.resolve(__dirname, 'qa-fonts.cjs'),
})

const next = require('next')
const loadConfig = require('next/dist/server/config').default
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants')
const port = 3099
const hostname = 'localhost'

async function main() {
  const conf = await loadConfig(PHASE_DEVELOPMENT_SERVER, process.cwd())
  const app = next({ dev: true, webpack: true, hostname, port, conf: { ...conf, distDir: '.next/qa-isolated' } })
  await app.prepare()
  const handler = app.getRequestHandler()
  const server = createServer((request, response) => void handler(request, response))
  server.on('error', error => { console.error(error.code || error.name); process.exitCode = 1 })
  server.listen(port, '127.0.0.1', () => console.log('Isolated QA server ready on port 3099'))
}

main().catch(error => { console.error(error.code || error.message); process.exitCode = 1 })
