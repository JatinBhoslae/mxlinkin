const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const ts = require('typescript')

const directory = 'QA_REPORTS'
const evidence = path.join(directory, 'evidence')
const read = file => fs.readFileSync(file, 'utf8')
const json = (file, fallback) => {
  try { return JSON.parse(read(file).replace(/^\uFEFF/, '')) } catch { return fallback }
}
const write = (file, content) => fs.writeFileSync(path.join(directory, file), content + '\n')
const lines = output => output.trim().split(/\r?\n/).filter(Boolean)
const files = [...new Set(lines(execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 8e6 })))].filter(file => !file.startsWith(directory + '/') && fs.existsSync(file))
const routeOf = file => '/' + file.split('/').slice(1, -1).filter(segment => !segment.startsWith('@') && !/^\([^)]*\)$/.test(segment)).join('/')
const toRoute = file => ({ file, route: routeOf(file) })
const pages = files.filter(file => /^app\/(?:.*\/)?page\.[jt]sx?$/.test(file) && !file.split('/').some(part => part.startsWith('_'))).map(toRoute)
const methods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])
const handlers = files.filter(file => /^app\/(?:.*\/)?route\.[jt]sx?$/.test(file) && !file.split('/').some(part => part.startsWith('_'))).map(file => {
  const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true)
  const names = tree.statements.flatMap(statement => {
    if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) return statement.exportClause.elements.map(e => e.name.text)
    if (!statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) return []
    if (ts.isVariableStatement(statement)) return statement.declarationList.declarations.map(declaration => declaration.name.getText(tree))
    return ts.isFunctionDeclaration(statement) ? [statement.name?.text] : []
  })
  return { ...toRoute(file), methods: [...new Set(names.filter(name => methods.has(name)))] }
})
const schema = read('prisma/schema.prisma')
const models = [...schema.matchAll(/^model (\w+)\s*\{([\s\S]*?)^}/gm)].map(([, name, body]) => ({ name, table: body.match(/@@map\("([^"]+)"\)/)?.[1] ?? name, body }))
const enums = [...schema.matchAll(/^enum (\w+)\s*\{([\s\S]*?)^}/gm)].map(([, name, body]) => [name, body.trim().replace(/\s+/g, ' ')])
const migrations = files.filter(file => /^prisma\/migrations\/[^/]+\/migration\.sql$/.test(file))
const rootOf = route => route.split('/')[1] === 'api' ? route.split('/')[2] : route.split('/')[1] || '(home)'
const areas = [...new Set([...pages, ...handlers].map(item => rootOf(item.route)))].sort()
const cases = ['browser', 'browser-isolated', 'browser-copied', 'http', 'http-isolated', 'http-copied', 'http-retry', 'auth-isolated', 'handlers-isolated', 'checks'].flatMap(file => {
  const rows = json(path.join(evidence, file + '.json'), [])
  if (file === 'browser-isolated' || file === 'http-isolated') {
    return rows.map(row => ({ ...row, id: 'IS-' + row.id, actual: row.actual + ' (first QA mirror did not discover the application routes)', status: 'BLOCKED', severity: '—', evidence: 'evidence/' + file + '.json' }))
  }
  if (file.endsWith('-copied')) return rows.map(row => ({ ...row, id: 'QA-' + row.id, evidence: row.evidence || 'evidence/' + file + '.json' }))
  return rows
})
const database = json(path.join(evidence, 'database.json'), null)
const isolated = json(path.join(evidence, 'isolated-db.json'), [])
cases.push(...isolated)
const suite = json(path.join(evidence, 'jest-summary.json'), null)
if (suite) {
  for (const file of suite.testResults) {
    const source = file.name
    for (const assertion of file.assertionResults) {
      cases.push({ id: `JEST-${cases.filter(row => row.id.startsWith('JEST-')).length + 1}`, module: 'Automated', feature: assertion.fullName, expected: 'Existing test assertion succeeds', actual: assertion.status, status: assertion.status === 'passed' ? 'PASS' : assertion.status === 'failed' ? 'FAIL' : 'NOT TESTED', severity: assertion.status === 'failed' ? 'Medium' : '—', evidence: source })
    }
    if (!file.assertionResults.length && file.status === 'failed') cases.push({ id: `JEST-SUITE-${cases.length}`, module: 'Automated', feature: source, expected: 'Suite loads and executes', actual: 'Suite failed before individual assertions completed', status: 'FAIL', severity: 'Medium', evidence: source })
  }
}
const executable = row => row.status === 'PASS' || row.status === 'FAIL'
const capturedPage = (row, route) => row.module === 'Frontend' && row.feature.startsWith(route + ' at ')
const capturedApi = (row, route, method) => row.module === 'API' && (row.feature === `${method} ${route}` || row.feature === `${method} ${route} without session`)
const probesPerArea = new Map()
for (const row of cases.filter(executable)) {
  const route = row.module === 'Frontend' ? row.feature.split(' at ')[0] : row.module === 'API' ? row.feature.split(' ')[1] : ''
  if (!route) continue
  const area = rootOf(route)
  probesPerArea.set(area, (probesPerArea.get(area) ?? 0) + 1)
}
const pageCases = pages.map((page, index) => ({
  id: `PAGE-${index + 1}`, module: 'Frontend', feature: page.route,
  expected: 'Complete page and interactive workflows pass',
  actual: cases.some(row => capturedPage(row, page.route)) ? 'Anonymous browser smoke documented separately. Full interaction and authorized journey pending.' : 'Route inventoried. No linked browser execution.',
  status: 'NOT TESTED', severity: '—', evidence: page.file,
}))
const apiCases = handlers.flatMap((handler, index) => (handler.methods.length ? handler.methods : ['(unresolved method)']).map(method => ({
  id: `ENDPOINT-${index + 1}-${method}`, module: 'API', feature: `${method} ${handler.route}`,
  expected: 'Contract, access controls, edge cases and applicable data consistency are verified',
  actual: cases.some(row => capturedApi(row, handler.route, method)) ? 'Anonymous HTTP probe documented separately. Full method behavior pending.' : 'Handler inventoried. No linked complete contract test.',
  status: method === 'GET' || method === 'HEAD' || method === 'OPTIONS' || method.startsWith('(') ? 'NOT TESTED' : 'BLOCKED',
  severity: '—', evidence: handler.file,
})))
const modelCases = models.map((model, index) => ({
  id: `MODEL-${index + 1}`, module: 'Database', feature: model.name, expected: 'Physical table present in configured schema',
  actual: database ? (database.tables.some(column => column.table_name === model.table) ? 'Table present' : 'Table absent') : 'Catalog evidence unavailable',
  status: database ? (database.tables.some(column => column.table_name === model.table) ? 'PASS' : 'FAIL') : 'BLOCKED',
  severity: '—', evidence: database ? 'evidence/database.json' : 'prisma/schema.prisma',
}))
const all = [...cases, ...pageCases, ...apiCases, ...modelCases]
const clean = value => String(value ?? '').replaceAll('|', '\\|').replace(/\r?\n/g, ' ')
const table = rows => '| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |\n|---|---|---|---|---|---|---|---|\n' +
  rows.map(row => '| ' + [row.id, row.module, row.feature, row.expected, row.actual, row.status, row.severity, row.evidence].map(clean).join(' | ') + ' |').join('\n')
const heading = title => `# ${title}\n\n`
const by = (name, includePlanned = false) => (includePlanned ? all : cases).filter(row => row.module === name)
const loc = file => file.split('/').join('/')
const fileList = (title, selection) => `## ${title} (${selection.length})\n\n` + selection.map(file => `- \`${loc(file)}\``).join('\n') + '\n\n'
const components = files.filter(file => /^(app|components)\//.test(file) && /\.tsx$/.test(file) && !/(?:^|\/)(?:page|layout|loading|error|not-found|template|default)\.tsx$/.test(file))
const services = files.filter(file => /^(lib|hooks|services|server|scripts)\//.test(file) && /\.[cm]?[jt]sx?$/.test(file))
const routeInfrastructure = files.filter(file => /^app\//.test(file) && /\/(layout|loading|error|not-found|template|default)\.[jt]sx?$/.test(file))
const configFiles = files.filter(file => !file.includes('/') && /(?:config|\.env\.example|middleware|proxy|auth|lock|package)/.test(file))
const packageInfo = json('package.json', {})
const dependencyList = Object.entries(packageInfo.dependencies ?? {}).map(([name, version]) => `- \`${name}${'@'}${version}\``).join('\n')

write('PROJECT_ANALYSIS.md', heading('MXLinkin project analysis') +
  'Audit plan\n\n1. Inventory the working tree and discover paths through the Next.js App Router.\n2. Run compiler, lint, existing mocked tests, and a Windows production build.\n3. Run anonymous browser and HTTP checks on the local app.\n4. Inspect the PostgreSQL catalog in a read-only transaction. Use a separately verified target for synthetic writes.\n5. Triage the evidence and track outstanding journeys.\n\n' +
  `## Architecture\n\nNext.js ${packageInfo.dependencies.next}, React ${packageInfo.dependencies.react}, TypeScript, Node.js, Prisma with PostgreSQL, Auth.js and Socket.IO. App Router pages and route handlers own the HTTP entry points. Root \`proxy.ts\` applies headers and selected route authentication. Tailwind supplies styling.\n\n` +
  'External integration code includes Agora, Stripe, Redis, OpenAI, SendGrid, Twilio, Algolia, AWS SDK and Sentry. Presence in source or dependencies does not prove an integration is configured or operational. Environment values and credentials are excluded from evidence.\n\n' +
  `Indexed ${files.length} Git-visible files in the current working tree, including untracked app files and existing user changes. Generated outputs, ignored runtime data, and dependency internals are excluded.\n\n## Runtime dependencies\n\n${dependencyList}\n\n` +
  fileList('Top-level configuration and environment templates', configFiles) +
  fileList('App Router layouts and special boundaries', routeInfrastructure) +
  fileList('UI component candidates', components) + fileList('Service, hook and script candidates', services) +
  '## Maintenance review\n\nParallel module roots such as messaging/messages, company/companies, and profile/profiles require a caller and route-parity review before any consolidation. Similar names alone do not establish that a path is unused. Multiple runtime services and provider credentials increase the integration test scope. Detailed findings are in [Bug report](BUG_REPORT.md).')

write('FEATURE_INVENTORY.md', heading('Feature and route inventory') +
  'Feature areas are measured as distinct first segments across discovered pages and route handlers. They are namespace counts and may include infrastructure or overlapping product areas. Route file discovery establishes implementation presence only.\n\n' +
  '| Area | Page files | Handler files | Executed runtime probes |\n|---|---:|---:|---:|\n' +
  areas.map(area => `| ${area} | ${pages.filter(p => rootOf(p.route) === area).length} | ${handlers.filter(h => rootOf(h.route) === area).length} | ${probesPerArea.get(area) ?? 0} |`).join('\n') +
  '\n\n## Pages\n\n| Path | Source |\n|---|---|\n' + pages.map(item => `| \`${item.route}\` | \`${item.file}\` |`).join('\n') +
  '\n\n## Route handlers\n\n| Path | Methods | Source |\n|---|---|---|\n' + handlers.map(item => `| \`${item.route}\` | ${item.methods.join(', ') || 'Inspect exports'} | \`${item.file}\` |`).join('\n') +
  '\n\n## Prisma models\n\n' + models.map(model => `- ${model.name} → \`${model.table}\``).join('\n') +
  '\n\n## Prisma enums and role-related values\n\n' + enums.map(([name, values]) => `- ${name} — \`${values}\``).join('\n') +
  '\n\nAuth.js sessions, administrative access, scheme-level membership roles, and owner-scoped actions require separate authorization verification. Runtime test coverage is in the frontend, API, and database reports. UI components, services and special route boundaries listed in Project Analysis remain unverified individually unless linked from a runtime case.')

write('FRONTEND_TEST_REPORT.md', heading('Frontend test report') +
  'Edge and Playwright anonymous local requests at 375, 768, 1024 and 1440px. The runner measures response status, visible body content, document overflow and uncaught page exceptions at the smoke checkpoint. External browser requests and browser mutations were intercepted. The separate isolated instance uses a local font fallback to avoid network access. This does not exercise all view states or authenticated workflows.\n\n' +
  table(by('Frontend')) + '\n\n## Full page workflows\n\n' + table(pageCases))
write('BACKEND_API_TEST_REPORT.md', heading('Backend and API test report') +
  'Anonymous local GET probes verify only the specified response. Existing Jest API, component and hook suites ran with a non-operational database URL and local Redis address so they could exercise their mocks without contacting the configured database. Synthetic authentication results, when present, use a separate application server and verified disposable PostgreSQL instance. Method inventory stays pending until success, errors, authorization, data consistency and applicable integrations have credible evidence.\n\n' +
  table([...by('API'), ...by('Automated')]) + '\n\n## Full endpoint cases\n\n' + table(apiCases))

const liveTables = new Set(database?.tables.map(column => column.table_name) ?? [])
const modelTables = new Set(models.map(model => model.table))
const missingModels = models.filter(model => !liveTables.has(model.table))
const extraTables = [...liveTables].filter(name => !modelTables.has(name))
write('DATABASE_TEST_REPORT.md', heading('PostgreSQL and Prisma test report') +
  (database ? `The configured endpoint is ${database.loopback ? 'loopback' : 'non-loopback'}. It was queried in a transaction with \`transaction_read_only=${database.catalog.read_only}\`. Catalog counts were ${database.catalog.tables} tables, ${database.catalog.indexes} indexes and ${database.catalog.foreign_keys} foreign keys. No user records were extracted.\n\nCatalog-only tables: ${extraTables.join(', ') || 'none'}. Missing Prisma model tables: ${missingModels.map(model => model.table).join(', ') || 'none'}. This comparison does not prove field, index or constraint parity.\n\n` : 'Configured database catalog evidence is unavailable.\n\n') +
  '## Migration inventory\n\n' + migrations.map(file => {
    const applied = database?.migrations.find(migration => migration.migration_name === path.basename(path.dirname(file)))
    return `- \`${file}\` — ${applied ? (applied.finished && !applied.rolled_back ? 'finished in catalog' : 'not finished or rolled back') : 'no matching applied record observed'}`
  }).join('\n') + '\n\n' +
  table(by('Database', true)))

write('SECURITY_AUDIT_REPORT.md', heading('Security audit report') +
  'Scope includes defensive source inspection and normal anonymous requests to localhost. No intrusive payloads, live credential exposure, external target testing, payment, email or real-account mutations were used. Registry advisory data was unavailable under the execution environment.\n\n' +
  'The local proxy sets response protections and selected redirects. Per-handler authentication, role checks, upload validation, password handling, session handling and delegation must be evaluated at their own boundaries. Static signals are documented in [Bug report](BUG_REPORT.md).\n\n' +
  table([...by('Security'), ...by('API').filter(row => row.feature.includes('without session'))]))
write('PERFORMANCE_TEST_REPORT.md', heading('Local performance test report') +
  'The load runner performs single bursts of 10, 50 and 100 anonymous requests to the local Auth.js session endpoint. The original development server timed out. The copied isolated server provides a separate measurement with the same endpoint and concurrency levels. The stopwatch includes development compilation and machine contention. For timed-out bursts, timings measure the observed wait rather than successful service latency. CPU and server RSS were not sampled. Database-heavy queries, authenticated traffic, media delivery and sustained throughput remain untested.\n\n' + table(by('Performance')))
write('DEPLOYMENT_READINESS.md', heading('Deployment readiness') +
  'The package build command uses POSIX inline assignment and was tested on Windows. A separate direct Next CLI run captures available build evidence. Auth, storage, streaming, workers and payment/email services require staging verification before deployment. The host must support a compatible Node.js process, a reverse proxy with WebSocket upgrades, durable shared media storage and PostgreSQL connectivity. cPanel compatibility requires a staging deployment on the intended host. No deployment was performed.\n\n' + table(by('Deployment')))

const count = status => all.filter(row => row.status === status).length
const executed = count('PASS') + count('FAIL')
const applicable = all.length - count('NOT APPLICABLE')
const percent = (numerator, denominator) => denominator ? `${(numerator * 100 / denominator).toFixed(1)}%` : 'N/A'
const measuredAreas = areas.filter(area => probesPerArea.has(area))
const bugCounts = json(path.join(evidence, 'bug-counts.json'), {})
write('FINAL_QA_SUMMARY.md', heading('MXLinkin final QA summary') +
  '**Production verdict — readiness not established.** Resolve the confirmed release-tooling issues, then complete authenticated end-to-end and integration coverage on an isolated staging target.\n\n' +
  `| Metric | Measured result |\n|---|---:|\n| Feature areas discovered | ${areas.length} |\n| Page files discovered | ${pages.length} |\n| API and route handlers discovered | ${handlers.length} |\n| Prisma models discovered | ${models.length} |\n| Total enumerated test cases | ${all.length} |\n| Passed | ${count('PASS')} |\n| Failed | ${count('FAIL')} |\n| Blocked | ${count('BLOCKED')} |\n| Not tested | ${count('NOT TESTED')} |\n| Not applicable | ${count('NOT APPLICABLE')} |\n| Confirmed critical bugs | ${bugCounts.Critical ?? 0} |\n| Confirmed high bugs | ${bugCounts.High ?? 0} |\n| Confirmed medium bugs | ${bugCounts.Medium ?? 0} |\n| Confirmed low bugs | ${bugCounts.Low ?? 0} |\n| Feature area probe coverage | ${measuredAreas.length}/${areas.length} (${percent(measuredAreas.length, areas.length)}) |\n| Test execution | ${executed}/${applicable} (${percent(executed, applicable)}) |\n| Test pass rate among executed cases | ${count('PASS')}/${executed} (${percent(count('PASS'), executed)}) |\n\n` +
  'Feature area coverage counts areas with at least one executed anonymous browser or HTTP probe. The test table includes observed checks, catalog checks, and explicit pending page and API rows. It is not a statement that every possible edge case was enumerated.\n\n' +
  '| Area | Status |\n|---|---|\n| Frontend | Anonymous viewport smoke and individual workflow gaps documented |\n| Backend | Selected GET and existing test assertions only |\n| Database | Catalog and any isolated synthetic checks documented. Full application integrity remains pending |\n| Security | Defensive static and selected anonymous checks. Comprehensive authorization and dependency verification pending |\n| Performance | Local endpoint bursts only |\n| Deployment | See build, lint, type and startup evidence |\n\n' +
  'Priority is production-build and test harness reliability, followed by authenticated access-control coverage, migration reproducibility, feature journeys, and realistic load testing.\n\n' +
  ['PROJECT_ANALYSIS', 'FEATURE_INVENTORY', 'FRONTEND_TEST_REPORT', 'BACKEND_API_TEST_REPORT', 'DATABASE_TEST_REPORT', 'SECURITY_AUDIT_REPORT', 'PERFORMANCE_TEST_REPORT', 'BUG_REPORT', 'DEPLOYMENT_READINESS'].map(name => `- [${name}](${name}.md)`).join('\n'))
console.log(JSON.stringify({ areas: areas.length, pages: pages.length, handlers: handlers.length, models: models.length, tests: all.length, passed: count('PASS'), failed: count('FAIL'), blocked: count('BLOCKED'), untested: count('NOT TESTED'), measuredAreas: measuredAreas.length }))
