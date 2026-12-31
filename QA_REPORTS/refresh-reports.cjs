
const fs = require('node:fs')
const path = require('node:path')
const dir = __dirname
const marker = '\n## December 13 current checkout audit\n'
const read = name => {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'evidence', name + '.json'), 'utf8').replace(/^\uFEFF/, '')) }
  catch { return null }
}
const write = (name, body) => {
  const file = path.join(dir, name + '.md')
  const previous = fs.readFileSync(file, 'utf8').split(marker)[0].trimEnd()
  fs.writeFileSync(file, previous + marker + '\n' + body.trim() + '\n')
}
const esc = value => String(value ?? '').replace(/[\r\n]+/g, ' ').replaceAll('|', '\\|')
const table = rows => [
  '| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |',
  '|---|---|---|---|---|---|---|---|',
  ...rows.map(row => '| ' + row.map(esc).join(' | ') + ' |'),
].join('\n')
const row = (id, module, feature, expected, actual, status, severity, evidence) =>
  [id, module, feature, expected, actual, status, severity, evidence]
const fromSmoke = (name, module) => (read(name) || []).filter(x => x.module === module)
  .map(x => row(x.id, x.module, x.feature, x.expected, x.actual, x.status, x.severity, x.evidence || 'evidence/' + name + '.json'))
const browser = [...fromSmoke('browser-current', 'Frontend'), ...fromSmoke('admin-current', 'Frontend')]
const http = [...fromSmoke('http-current', 'API'), ...fromSmoke('auth-current', 'API'), ...fromSmoke('api-warm-current', 'API')]
const load = fromSmoke('http-current', 'Performance')
const jest = read('jest-current')
const jestRows = jest?.testResults.flatMap((suite, s) => {
  const source = path.relative(process.cwd(), suite.name).replaceAll('\\', '/')
  if (!suite.assertionResults.length && suite.status === 'failed') return [
    row('CUR-JEST-' + (s+1), 'Automated', source, 'Suite loads', 'Suite failed before assertions completed', 'FAIL', 'Medium', source)
  ]
  return suite.assertionResults.map((test, t) => row(
    'CUR-JEST-' + (s+1) + '-' + (t+1), 'Automated', test.fullName, 'Assertion succeeds',
    test.status, test.status === 'passed' ? 'PASS' : test.status === 'failed' ? 'FAIL' : 'NOT TESTED',
    test.status === 'failed' ? 'Medium' : '', source
  ))
}) || []
const lint = read('lint-current')
const lintTotals = lint?.reduce((sum, file) => [sum[0] + file.errorCount, sum[1] + file.warningCount], [0,0])
const tool = read('run-current') || {}
const db = [
  row('CUR-DB-01', 'Database', 'Prisma schema validation', 'Valid schema', 'Valid', 'PASS', '', 'prisma validate'),
  row('CUR-DB-02', 'Database', 'Configured database migration status', 'No pending migrations', '42 migrations found and schema up to date', 'PASS', '', 'prisma migrate status'),
  row('CUR-DB-03', 'Database', 'QA fixture target', 'Separate empty database initialized', 'Verified isolated target, then created schema with Prisma', 'PASS', '', 'Prisma db push --skip-generate'),
  row('CUR-DB-04', 'Database', 'Known fixture residue', 'No known job-suite fixtures in configured database', '132 users, 96 posts, 0 matching fixture users, 0 matching fixture jobs', 'PASS', '', 'Read-only Prisma counts'),
]
db.push(...fromSmoke('db-current', 'Database'))
const catalog = read('catalog-current')
if (catalog) {
  db.push(row('CUR-DB-06', 'Database', 'Catalog and relation validation', 'Existing generated models have backing tables and validated foreign keys', '177 tables, 665 indexes, 240 validated foreign keys, zero missing generated-model tables', 'PASS', '', 'evidence/catalog-current.json'))
  db.push(row('CUR-DB-07', 'Database', 'Generated Prisma client matches schema', 'All 174 declared models have delegates', 'Generated client has 173 models and lacks ResumeDraft', 'FAIL', 'Medium', 'prisma/schema.prisma:1687 and generated Prisma DMMF'))
}
if (read('columns-current')) db.push(row('CUR-DB-08', 'Database', 'Generated model columns and stored NULLs', 'Each generated scalar field has a backing column', '1,581 checked, none missing. No NULL rows in 25 nullable list columns audited', 'PASS', '', 'evidence/columns-current.json'))
const security = [
  row('CUR-SEC-01', 'Security', 'Registry advisory gate', 'No critical or high dependency findings', '79 package findings, including 8 critical, 26 high, 43 moderate, 2 low', 'FAIL', 'Critical', 'npm audit --json'),
  row('CUR-SEC-03', 'Security', 'Sensitive files in Git index', 'Database backup artifacts and active secrets stay outside version control', 'Three backup artifacts and .env.example.backup are tracked. Five nonempty secret-like config fields match active local values', 'FAIL', 'High', 'git ls-files and redacted value comparison'),
  row('CUR-SEC-02', 'Security', 'Provider and payment integration security', 'Verify sandbox provider flows', 'Provider credentials and mocks unavailable for full workflows', 'BLOCKED', '', 'Historical feature inventory and current coverage'),
]
const deployment = [
  row('CUR-DEP-01', 'Deployment', 'TypeScript', 'Zero diagnostics', 'Compiler failed on Auth.js and Prisma mocks', 'FAIL', 'High', '__tests__/api/contacts-import-route.test.ts:23'),
  row('CUR-DEP-02', 'Deployment', 'ESLint on app and test roots', 'Zero lint errors', lintTotals ? lintTotals[0] + ' errors and ' + lintTotals[1] + ' warnings' : 'No completed lint report captured', lintTotals ? lintTotals[0] ? 'FAIL' : 'PASS' : 'BLOCKED', 'Medium', 'evidence/lint-current.json'),
  row('CUR-DEP-03', 'Deployment', 'Production compilation', 'Successful build', tool.build || 'No verified artifact. Font fetching emitted EACCES', tool.buildStatus || 'BLOCKED', 'High', 'Next.js webpack build output'),
  row('CUR-DEP-04', 'Deployment', 'Production-mode startup', 'Fresh production artifact serves requests', 'Fresh artifact unavailable', 'BLOCKED', '', 'Depends on CUR-DEP-03'),
  row('CUR-DEP-05', 'Deployment', 'Playwright config alignment', 'Runner probes actual web server port', '75 cases discovered. Runner probes port 3000 while npm run dev uses 3069', 'FAIL', 'Medium', 'playwright.config.ts and package.json'),
]
const note = 'The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.'
write('PROJECT_ANALYSIS', note + '\n\nThe audit used the existing route and model inventory, inspected the toolchain, ran isolated Jest and anonymous browser/API checks, compared migration status, and queried npm advisories. The QA app mirror used synthetic PostgreSQL data and blanked service credentials. See the final summary for remaining coverage limits.')
write('FEATURE_INVENTORY', note + '\n\nThe inventory above distinguishes route and model discovery from workflow verification. This run did not add product features. Every area without current evidence retains its earlier coverage label. Historical execution does not establish that the same path passes in this checkout.')
write('FRONTEND_TEST_REPORT', note + '\n\n' + table(browser) + '\n\nThe browser checks cover page rendering and viewport overflow. Form submissions, accessibility conformance, authenticated navigation, cross-browser testing, and media interactions still require dedicated runs.')
write('BACKEND_API_TEST_REPORT', note + '\n\n' + table([...http, ...jestRows]) + '\n\nMocked failures establish a test regression and need a separate isolated reproduction to confirm a runtime product bug. The remaining methods and permission cases stay unverified.')
write('DATABASE_TEST_REPORT', note + '\n\n' + table(db) + '\n\nThe first Jest launch loaded the app-configured database and ran synthetic fixture writes and cleanup before it was stopped. The read-only residue check covered known job-suite fixtures and headline row counts. It cannot establish that every table is unchanged. The repeat used a separate database. No reset, truncation, or destructive migration was issued.')
write('SECURITY_AUDIT_REPORT', note + '\n\n' + table(security) + '\n\nThe live registry result supersedes the offline advisory count. Findings count affected packages and can overlap advisory IDs. Application exploitability was not established. Prioritize production dependency paths, including Auth.js and Next.js. Review ownership, privacy, uploads and session handling defensively. No exploit payloads were developed or executed.')
write('PERFORMANCE_TEST_REPORT', note + '\n\n' + table(load) + '\n\nThe test uses a local development server and a single endpoint. Build overhead, concurrent QA tools and machine load affect results. Production capacity, CPU attribution, sustained throughput and database plans remain unverified.')
write('DEPLOYMENT_READINESS', note + '\n\n' + table(deployment) + '\n\nThe earlier Windows inline assignment issue refers to the older package script. The current script uses cross-env. cPanel and production hosting are unverified. Next.js runtime features require a compatible Node host and PostgreSQL connectivity.')
write('BUG_REPORT', note + '\n\n' + [
  '### CUR-SEC-01 Dependency release gate fails',
  '',
  '- **Critical, confirmed dependency finding.** Run the read-only registry audit from the workspace. Expected no critical or high findings. Actual 8 critical and 26 high package findings. Affected configuration is package-lock.json. Plan patched dependency upgrades, review production reachability, rerun the registry audit, then run auth and API regressions.',
  '',
  '### CUR-SEC-03 Database backups and environment backup are tracked',
  '',
  '- **High, confirmed source-control exposure.** Run git ls-files for the two dump files, the SQL archive and .env.example.backup. The files are tracked. A redacted comparison found five matching nonempty secret-like configuration values. Credential validity and repository access were not tested. Confirm who had access, rotate any active exposed credentials, remove the artifacts from tracking, and coordinate history remediation with the repository owner.',
  '',
  '### CUR-DEP-01 TypeScript fails on test mocks',
  '',
  '- **High, confirmed.** Run tsc with no emit. The expected zero-diagnostic result fails at __tests__/api/contacts-import-route.test.ts:23 and other Auth.js and Prisma test mocks. Model the mocked session helper and Prisma methods with explicit test types, then rerun the compiler.',
  '',
  '### CUR-DB-05 Jest fixture target lacks an isolation guard',
  '',
  '- **High, confirmed.** Source evidence is __tests__/jobs.test.ts:35 and :53 plus Jest environment loading in jest.config.js. The suite created and cleaned up fixtures against the configured database on the first run. Expected an early refusal on any non-QA database. Add a shared preflight that verifies the actual server/database identity before allowing writes. Verify the gate with a mocked connection in CI.',
  '',
  '### CUR-DB-07 Generated Prisma client lags the checked-in schema',
  '',
  '- **Medium, confirmed locally.** Compare Prisma.dmmf.datamodel.models with the model declarations in prisma/schema.prisma. Expected 174 models. Actual 173, with ResumeDraft missing. Regenerate Prisma Client in a clean install and add a CI check for generated schema drift. Application runtime impact was not established.',
  '',
  '### CUR-DEP-05 Playwright readiness port mismatch',
  '',
  '- **Medium, confirmed by config review.** In playwright.config.ts the default base URL and readiness URL use 3000. The npm dev command in package.json uses 3069. Give the QA runner one dedicated isolated server URL and use it for launch and readiness.',
].join('\n'))
const gaps = [
  row('CUR-GAP-01', 'Frontend', 'All remaining interactive controls, responsive pages and themes', 'Per-page visual and interaction checks', 'Only selected pages and existing Jest assertions exercised', 'NOT TESTED', '', 'FEATURE_INVENTORY.md'),
  row('CUR-GAP-02', 'Frontend', 'Accessibility and back/refresh behavior', 'Keyboard, labels, focus and navigation workflows verified', 'Selected rendering checks did not cover these workflows', 'NOT TESTED', '', 'FRONTEND_TEST_REPORT.md'),
  row('CUR-GAP-03', 'API', 'Remaining mutation, pagination, timeout and concurrency contracts', 'Each documented API method verified', 'No complete synthetic fixture matrix for the remaining endpoints', 'NOT TESTED', '', 'BACKEND_API_TEST_REPORT.md'),
  row('CUR-GAP-04', 'Authentication', 'Registration, verification, OTP, reset and OAuth', 'Sandbox messages, providers and tokens verified', 'Verified credentials path only. Provider and email test infrastructure unavailable', 'BLOCKED', '', 'BACKEND_API_TEST_REPORT.md'),
  row('CUR-GAP-05', 'Authorization', 'Admin, suspension, deletion and cross-user permissions', 'Positive and negative role cases verified across modules', 'Resume ownership and selected anonymous gates exercised', 'NOT TESTED', '', 'SECURITY_AUDIT_REPORT.md'),
  row('CUR-GAP-06', 'Integrations', 'Real-time services, billing, email, AI and uploads', 'Sandbox end-to-end integrations and error handling verified', 'No verified provider sandbox for complete workflows', 'BLOCKED', '', 'FEATURE_INVENTORY.md'),
  row('CUR-GAP-07', 'Database', 'All-table integrity, migration replay, index plans and pooling', 'Reproducible migrations and query behavior verified', 'Catalog and four synthetic constraint checks completed', 'NOT TESTED', '', 'DATABASE_TEST_REPORT.md'),
  row('CUR-GAP-08', 'Performance', 'Sustained load and resource attribution', 'Staging CPU, memory, bundle and query performance measured', 'Only local one-endpoint bursts completed', 'NOT TESTED', '', 'PERFORMANCE_TEST_REPORT.md'),
  row('CUR-GAP-09', 'Deployment', 'Hosted production and cPanel', 'Selected target and production runtime verified', 'No staging host supplied', 'BLOCKED', '', 'DEPLOYMENT_READINESS.md'),
]
const all = [...gaps, ...browser, ...http, ...load, ...jestRows, ...db, ...security, ...deployment]
const counts = Object.fromEntries(['PASS','FAIL','BLOCKED','NOT TESTED','NOT APPLICABLE'].map(s => [s,all.filter(r=>r[5]===s).length]))
const executed=counts.PASS+counts.FAIL
const pct=(a,b)=>b ? (100*a/b).toFixed(1)+'%' : 'N/A'
const areas=new Set([...browser,...http].filter(r=>['PASS','FAIL'].includes(r[5])).map(r=>r[2].split(' ')[0]==='GET'?r[2].split(' ')[1]?.split('/')[2]:r[2].split('/')[1]?.split(' ')[0]).filter(x=>x!==undefined))
write('FINAL_QA_SUMMARY', note + '\n\n**Production verdict: do not release.** The current registry audit, TypeScript check and missing verified production artifact block release.\n\n' +
  '| Current checkout metric | Result |\n|---|---:|\n' +
  Object.entries({...counts, 'Current cases recorded':all.length, 'Current cases executed':executed, 'Triaged critical finding groups':1, 'Triaged high findings':3, 'Triaged medium findings':2, 'Triaged low findings':0, 'Execution rate within current recorded cases':pct(executed,all.length), 'Pass rate among current executed cases':pct(counts.PASS,executed), 'Browser/API probe coverage across discovered areas':areas.size + '/119 (' + pct(areas.size,119) + ')'}).map(([k,v])=>'| '+k+' | '+v+' |').join('\n') +
  '\n\n### Remaining workflow coverage\n\n' + table(gaps) + '\n\nThe current inventory confirms 119 route feature areas, 216 App Router page files, 751 App Router handler files, 2 legacy API files, and 174 schema models. See the feature inventory for route-level gaps. Current audit percentages use only the recorded current cases. They do not measure all product workflows. Finding counts group release blockers and toolchain issues by root cause and do not count each dependency advisory or assertion as a separate application bug. Priorities are dependency triage, a database-target safety gate for Jest, type and build fixes, then authenticated workflows, external integration sandboxes and staging performance.')
console.log({counts, cases: all.length, browser: browser.length, http: http.length, load: load.length, jest: jest?.numTotalTests, lint: lintTotals})




