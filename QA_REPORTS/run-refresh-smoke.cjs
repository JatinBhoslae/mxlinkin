// Run against a local development server. Limits requests to read-only checks.
const fs = require('node:fs/promises')
const { performance } = require('node:perf_hooks')
const { chromium } = require('playwright')

const copied = process.argv.includes('--copied')
const isolated = copied || process.argv.includes('--isolated')
const suffix = '-current'
const origin = isolated ? 'http://localhost:3099' : 'http://localhost:3069'
const widths = [375, 768, 1024, 1440]
const pages = ['/search/people', '/feed', '/', '/about', '/auth/signin', '/profile', '/settings', '/resume-builder', '/streams', '/recordings', '/messaging', '/jobs', '/admin']
const protectedPages = new Set(['/profile', '/settings', '/admin'])
const cases = []
const add = (id, module, feature, expected, actual, status, severity = 'â€”', evidence = '') =>
  cases.push({ id, module, feature, expected, actual, status, severity, evidence })

async function browserTests() {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      await context.route('**/*', route => {
        const request = route.request()
        const sameOrigin = new URL(request.url()).origin === origin
        return sameOrigin && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort()
      })
      const page = await context.newPage()
      let errors = []
      page.on('pageerror', error => errors.push(error.name))
      for (const [index, path] of pages.entries()) {
        const id = `FE-${width}-${index + 1}`
        const expected = protectedPages.has(path) ? 'Anonymous access redirects to sign-in' : 'Page or sign-in gate renders without viewport overflow or uncaught errors'
        errors = []
        try {
          const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: width === widths[0] ? 60000 : 15000 })
          await page.locator('body').waitFor({ state: 'visible', timeout: 5000 })
          const measures = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - innerWidth,
            content: document.body.innerText.trim().length,
          }))
          const status = response?.status()
          const destination = new URL(page.url()).pathname
          const redirected = destination.startsWith('/auth/signin')
          const ok = status === 200 && measures.content > 0 && measures.overflow <= 2 && !errors.length &&
            (!protectedPages.has(path) || redirected)
          const evidence = !ok && measures.overflow > 2 && !redirected && ['/about', '/auth/signin'].includes(path)
            ? `evidence/current-${id}.png` : ''
          if (evidence) await page.screenshot({ path: `QA_REPORTS/${evidence}` }).catch(() => {})
          add(id, 'Frontend', `${path} at ${width}px`, expected,
            `HTTP ${status}, route ${destination}, overflow ${measures.overflow}px, uncaught errors ${errors.join(', ') || '0'}`,
            ok ? 'PASS' : 'FAIL', ok ? 'â€”' : 'Medium', evidence)
        } catch (error) {
          add(id, 'Frontend', `${path} at ${width}px`, expected, error.name, 'BLOCKED')
        }
        await fs.writeFile(`QA_REPORTS/evidence/browser${suffix}.json`, JSON.stringify(cases, null, 2))
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
}

async function apiTests() {
  const checks = [
    ['/api/resume/generated', 401], ['/api/resume/profile-preview', 401],
    ['/api/recordings', 401], ['/api/streams/my-streams', 401],
    ['/api/auth/session', 200],
  ]
  for (const [index, [path, expected]] of checks.entries()) {
    try {
      const response = await fetch(origin + path, { signal: AbortSignal.timeout(20000), redirect: 'manual' })
      add(`API-${index + 1}`, 'API', `GET ${path} without session`, `HTTP ${expected}`,
        `HTTP ${response.status}`, response.status === expected ? 'PASS' : 'FAIL',
        response.status === expected ? 'â€”' : 'High')
      await response.body?.cancel()
    } catch (error) {
      add(`API-${index + 1}`, 'API', `GET ${path}`, `HTTP ${expected}`, error.name, 'BLOCKED')
    }
  }
}

async function loadTests() {
  const path = '/api/auth/session'
  for (const concurrency of [10, 50, 100]) {
    const before = performance.now()
    const requests = await Promise.all(Array.from({ length: concurrency }, async () => {
      const start = performance.now()
      try {
        const response = await fetch(origin + path, { signal: AbortSignal.timeout(15000) })
        await response.arrayBuffer()
        return { ms: performance.now() - start, ok: response.ok }
      } catch {
        return { ms: performance.now() - start, ok: false }
      }
    }))
    const elapsed = performance.now() - before
    const times = requests.map(row => row.ms).sort((a, b) => a - b)
    const errors = requests.filter(row => !row.ok).length
    const avg = times.reduce((sum, value) => sum + value, 0) / concurrency
    const p95 = times[Math.ceil(concurrency * 0.95) - 1]
    add(`PERF-${concurrency}`, 'Performance', `GET ${path}, ${concurrency} concurrent requests`, 'Collect latency, throughput, and error rate',
      `Mean ${avg.toFixed(1)}ms, p95 ${p95.toFixed(1)}ms, ${(concurrency * 1000 / elapsed).toFixed(1)} req/s, ${(errors * 100 / concurrency).toFixed(1)}% errors`,
      errors === 0 ? 'PASS' : 'FAIL', errors === 0 ? 'â€”' : 'Medium')
  }
}

async function main() {
  await fs.mkdir('QA_REPORTS/evidence', { recursive: true })
  if (process.argv.includes('--http-only')) {
    await apiTests()
    await loadTests()
  } else {
    try {
      await browserTests()
    } catch (error) {
      add('FE-ENV', 'Frontend', 'Edge browser startup', 'Browser can run the viewport suite', error.message.split('\n')[0], 'BLOCKED')
    }
  }
  const kind = process.argv.includes('--http-only') ? 'http' : 'browser'
  const output = `${kind}${suffix}.json`
  await fs.writeFile(`QA_REPORTS/evidence/${output}`, JSON.stringify(cases, null, 2))
  console.log(`${cases.length} cases recorded in ${output}`)
}

main().catch(error => { console.error(error.name); process.exitCode = 1 })

