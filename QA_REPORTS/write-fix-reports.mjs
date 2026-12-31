
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const dir = 'QA_REPORTS'
const evidence = name => {
  const file = join(dir, 'evidence', name + '.json')
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) : null
}
const write = (name, body) => writeFileSync(join(dir, name + '.md'), body.trim() + '\n')
const table = (headers, rows) => [
  '| ' + headers.join(' | ') + ' |',
  '| ' + headers.map(() => '---').join(' | ') + ' |',
  ...rows.map(r => '| ' + r.map(v => String(v ?? '').replaceAll('|', '\\|').replace(/[\r\n]+/g, ' ')).join(' | ') + ' |'),
].join('\n')
const checks = evidence('fix-toolchain') || {}
const jest = evidence('jest-release-fix') || evidence('jest-final-fix')
const browser = evidence('playwright-release-fix')
const browserSmoke = [...(evidence('browser-fix') || []), ...(evidence('browser-mobile-fix') || [])]
const targeted = evidence('targeted-final-fix')
const allAudit = evidence('npm-audit-all-fix')
const retry = evidence('performance-test-retry')
const auth = evidence('auth-fix') || []
const lint = evidence('lint-fix')
const npm = evidence('npm-audit-fix')
const isPass = id => auth.some(row => row.id === id && row.status === 'PASS')
const testsPassed = jest?.numFailedTests === 0 && jest?.numFailedTestSuites === 0
const verified = 'FIXED AND VERIFIED'
const pending = 'PENDING'
const partial = 'PARTIALLY FIXED'
const blocked = 'BLOCKED'
const after = testsPassed ? verified : 'FIXED BUT NOT VERIFIED'
const suitePassed = name => [...(jest?.testResults || []), ...(targeted?.testResults || [])].some(suite => suite.name.endsWith(name) && suite.status === 'passed')
const recordingsVerified = suitePassed('recordings-filters.test.ts') ? verified : after
const contractVerified = ['contract-conformance-smoke.test.ts','jobs-route.test.ts','CompanyReviewsUI.test.tsx','video-upload-route.test.ts','video-process-route.test.ts','sales-routes-regression.test.ts','contacts-import-route.test.ts','ice-config-route.test.ts'].every(suitePassed) ? verified : after
const tokenVerified = suitePassed('jwt-token-types.test.ts') && isPass('AUTH-IS-01') && isPass('ADMIN-QA-03') ? verified : after
const callbackVerified = suitePassed('safe-callback-path.test.ts') ? verified : after

const rows = [
  ['QA-001', 'Portable Windows build', 'High', 'Old npm script used POSIX assignment', 'Use portable Next.js CLI and a Prisma prebuild step', 'package.json', checks.build ?? 'Production artifact remains unverified', 'PARTIALLY FIXED'],
  ['QA-002', 'Playwright readiness port mismatch', 'Medium', 'Ready probe and application port disagreed', 'Use one dedicated loopback origin and verify the synthetic database before starting Next', 'playwright.config.ts, scripts/start-playwright.mjs, next.config.ts', browser ? 'Playwright reached target and recorded browser outcomes' : 'Initial isolated server reached port 3099 and served browser/API requests', verified],
  ['QA-003', 'API and component test contract regressions', 'Medium', 'Mocks targeted the wrong auth boundary or obsolete response shape', 'Align existing assertions with route contracts and use a signed-in fixture for company reviews', '__tests__/api/*.test.ts, __tests__/components/CompanyReviewsUI.test.tsx', jest ? jest.numPassedTests + ' passed, ' + jest.numFailedTests + ' failed' : 'No completed suite', contractVerified],
  ['QA-004', 'Repository ESLint fails', 'Medium', 'Broad existing lint debt and QA mirrors included in scans', 'Exclude generated QA output. Keep the application rules active', 'eslint.config.mjs', lint ? lint.errors + ' errors and ' + lint.warnings + ' warnings on application and test roots before dependency reinstall' : 'Full clean run pending', partial],
  ['QA-005', 'Malformed recording filter yields HTTP 500', 'Medium', 'UUID and stream type passed to Prisma unchecked', 'Validate filters before the owner-scoped query', 'app/api/recordings/route.ts, __tests__/api/recordings-filters.test.ts', 'Jest checks HTTP 400, early query rejection and the valid owner scope', recordingsVerified],
  ['QA-006', 'Generated Prisma schema missing ResumeDraft', 'Medium', 'Installed generated client predates the workspace schema', 'Generate Prisma before build', 'package.json', checks.prisma ?? 'Initial generation hit a Windows DLL lock', checks.prismaOK ? verified : partial],
  ['QA-007', 'TypeScript fails on auth and Prisma mocks', 'High', 'Mocks were typed against overloaded NextAuth or generic Prisma delegates', 'Mock real auth boundary with accurate test fixtures and typed delegate mocks', '__tests__/api/*.test.ts, types/next-auth-admin.d.ts', checks.typecheck ?? 'Intermediate typecheck passed before later auth changes', checks.typecheckOK ? verified : 'FIXED BUT NOT VERIFIED'],
  ['CUR-SEC-01', 'Vulnerable npm dependencies', 'Critical', 'Outdated lockfile resolved affected dependency versions', 'Apply compatible audit updates and update Next.js within major 16', 'package.json, package-lock.json', npm ? npm.severity.total + ' production findings including ' + npm.severity.high + ' high and ' + npm.severity.critical + ' critical' : 'Registry result pending', partial],
  ['CUR-SEC-03', 'Backups and config tracked in Git', 'High', 'Sensitive artifacts in Git index', 'Stage removal from tracking and add ignores. Preserve local files', '.gitignore and four staged index entries', 'Confirmed local files exist after git rm --cached', partial],
  ['CUR-DB-05', 'Jest uses application database by default', 'High', 'Next.js loads the app environment before test fixtures execute', 'Require a distinct loopback QA URL and verify current_database() before fixtures run', 'jest.config.js, scripts/jest-database-setup.mjs', 'Unconfigured run rejected. Isolated suite executed', verified],
  ['FIX-01', 'Admin routes lacked a consistent server role check', 'High', 'Login-only or email-derived checks', 'Enforce User.isAdmin and ACTIVE status at the admin API boundary and sensitive handlers. Keep member report submission available', 'proxy.ts, auth.ts, lib/admin-helpers.ts, lib/api-auth.ts, app/api/admin/*', 'QA role checks returned member 403, admin 200 and suspended 401', ['ADMIN-QA-01','ADMIN-QA-02','ADMIN-QA-03'].every(isPass) ? verified : 'FIXED BUT NOT VERIFIED'],
  ['FIX-02', 'Token lifecycle and credential login boundaries', 'High', 'Token classes lacked separate claim checks. Credential login could create users', 'Check required JWT claims, distinguish token classes and require an active existing account for login and refresh', 'lib/jwt.ts, auth.ts, lib/api-auth.ts, app/api/auth/login/route.ts, app/api/auth/refresh/route.ts', 'Jest token checks plus isolated credentials and suspension checks', tokenVerified],
  ['FIX-03', 'Sign-in destination and demo password exposure', 'High', 'Query destination reached client navigation and demo UI contained a shared password', 'Limit callback to local paths and remove demo password/autofill', 'app/auth/signin/page.tsx, lib/safe-callback-path.ts', 'Jest local path and external destination checks', callbackVerified],
  ['FIX-04', 'Onboarding registration did not create an account', 'High', 'Form advanced local state without submitting registration', 'Call signup endpoint, validate input, create user/profile/verification record in a transaction and show the real mail outcome', 'app/onboarding/page.tsx, app/api/auth/signup/route.ts', checks.signup ?? 'Input tests included in the release regression run. Real mail delivery and full profile onboarding remain unverified', partial],
  ['FIX-05', 'Automatic OAuth linking without an explicit trusted linking flow', 'High', 'Providers enabled broad email-based account linking', 'Restore the Auth.js default requiring a linked account or explicit authenticated linking', 'auth.ts', 'Requires provider sandbox accounts', 'FIXED BUT NOT VERIFIED'],
]
const total = rows.length
const fixed = rows.filter(row => row[7] === verified).length
const headers = ['Bug ID','Issue','Severity','Root cause / original behavior','Implemented solution','Modified files','Verification evidence','Status']
const bugs = table(headers, rows)
write('BUG_FIX_REPORT', '# MXLinkin bug fixes\n\nTen original issue groups are tracked after combining duplicate audit IDs. Five new issue groups were found in focused review.\n\n' + bugs)
write('FIXED_BUGS', '# Verified MXLinkin fixes\n\n' + table(headers,rows.filter(r=>r[7]===verified)))
write('REMAINING_ISSUES', '# Remaining MXLinkin issues\n\n' + table(headers,rows.filter(r=>r[7]!==verified)) + '\n\nRemaining work includes tracked-history remediation and credential rotation after repository owner review, all-page and integration coverage, provider sandboxes, multi-instance broadcast and recording durability, profile onboarding persistence and staging infrastructure. The audit did not establish a product regression for every failed automation case.')
write('SECURITY_FIX_REPORT', '# Security fixes\n\n' + table(headers, rows.filter(r=>r[0].startsWith('CUR-SEC') || r[0].startsWith('FIX-'))) + '\n\nThe index removals leave previous commits untouched. Review repository access and rotate active exposed credentials. No credentials or external accounts were modified. An administrative user must have User.isAdmin set by an authorized operator. Application database roles were not changed.')
const jestStats = jest ? [jest.numPassedTests, jest.numFailedTests, jest.numPendingTests] : ['no result','no result','no result']
write('REGRESSION_TEST_REPORT', '# Regression testing\n\n' + table(['Check','Passed','Failed','Skipped or blocked','Evidence'],[
  ['Jest suite',...jestStats, evidence('jest-release-fix') ? 'evidence/jest-release-fix.json' : 'evidence/jest-final-fix.json'],
  ['Isolated live auth, admin and resume API',auth.filter(v=>v.status==='PASS').length,auth.filter(v=>v.status==='FAIL').length,auth.filter(v=>v.status==='BLOCKED').length,'evidence/auth-fix.json'],
  ['Playwright full Chromium project',browser?.stats?.expected??0,browser?.stats?.unexpected??0,browser?.errors?.length ? 'Blocked during QA server readiness or teardown' : (browser?.stats?.skipped??'Run incomplete'),'evidence/playwright-release-fix.json'],
  ['Read-only Edge viewport smoke',browserSmoke.filter(v=>v.status==='PASS').length,browserSmoke.filter(v=>v.status==='FAIL').length,browserSmoke.filter(v=>v.status==='BLOCKED').length,'evidence/browser-fix.json'],
  ['Targeted retry after fixture and timeout changes',targeted?.numPassedTests??'Unavailable',targeted?.numFailedTests??'Unavailable',targeted?.numPendingTests??'Unavailable','evidence/targeted-final-fix.json'],
  ['Isolated performance suite retry',retry?.numPassedTests??'Unavailable',retry?.numFailedTests??'Unavailable',retry?.numPendingTests??'Unavailable','evidence/performance-test-retry.json'],
]) + '\n\n' + table(['Scenario','Status','Observed'],auth.map(a=>[a.feature,a.status,a.actual])) +
  '\n\nAll write tests in this pass used the explicit QA database target. Full-suite attempts and targeted retries are reported separately. A timing assertion failed in one concurrent run and passed in isolation. The later full run had one company-review form timeout. The targeted run passed after that suite received an explicit 15-second timeout. Signed-out Edge smoke passed on all four widths after retrying the cold 375px checks. Selected runs used local Edge and mocked fonts. Firefox, WebKit, provider email/OAuth and complete application workflow coverage remain open.')
const before=evidence('http-current')||[]
const perf=evidence('http-fix')||[]
write('PERFORMANCE_COMPARISON', '# Local performance comparison\n\n' + table(['Concurrency','Audit result','Fix-pass result'],[10,50,100].map(n=>[n,before.find(x=>x.id==='PERF-'+n)?.actual,perf.find(x=>x.id==='PERF-'+n)?.actual])) + '\n\nThe measurements cover GET /api/auth/session on separate local development runs with different compile and background work. They do not establish a causal performance improvement or production capacity.')
write('PRODUCTION_READINESS', '# Production readiness\n\n**Do not release yet.**\n\n' + table(['Gate','Result'],[
 ['TypeScript',checks.typecheck??'Final full rerun pending'], ['Lint',lint ? lint.errors + ' errors and ' + lint.warnings + ' warnings in the last completed scoped run' : blocked],
 ['Prisma generation',checks.prisma??'Regeneration blocked by active Windows DLL on initial attempt'], ['Production build',checks.build??'No verified artifact'],
 ['Production startup',checks.start??'Requires verified artifact'], ['Production dependency audit',npm? npm.severity.total+' findings, '+npm.severity.high+' high, '+npm.severity.critical+' critical':blocked],
 ['cPanel and external services','Staging verification pending'],
]) + '\n\nClose remaining advisories and lint, run a clean build and production smoke test, then verify provider integrations and roles on staging.')
const list = checks.files || []
write('MODIFIED_FILES', '# Modified files for this fix pass\n\n' + (list.length ? list.map(f=>'- `'+f+'`').join('\n') : rows.map(r=>'- '+r[4]).join('\n')) + '\n\nUnrelated worktree changes were preserved. The reports and local test evidence are under QA_REPORTS. The four backup removals are Git index changes only.')
const finalPath=join(dir,'FINAL_QA_SUMMARY.md')
const marker='\n## Bug-fix and regression pass\n'
const original=readFileSync(finalPath,'utf8').split(marker)[0].trimEnd()
write('FINAL_QA_SUMMARY', original+marker+'\n**Production readiness remains blocked.**\n\n'+table(['Measure','Result'],[
 ['Original issue groups',10],['New issue groups',5],['Verified fixes',fixed],['Remaining issue groups awaiting work or verification',total-fixed],['Open high issue groups',rows.filter(r=>r[2]==='High'&&r[7]!==verified).length],['Open medium issue groups',rows.filter(r=>r[2]==='Medium'&&r[7]!==verified).length],['Current critical production advisories',npm?.severity.critical??'Unavailable'],['Current all-dependency audit findings',allAudit?.total??'Unavailable'],
 ['Jest passed',jestStats[0]],['Jest failed',jestStats[1]],['Jest skipped',jestStats[2]],
 ['Live auth/admin/resume API passed',auth.filter(v=>v.status==='PASS').length],['Production build',checks.build??'Unverified'],
 ['Modified paths recorded',list.length||'See inventory'],
])+ '\n\n[Bug fix report](BUG_FIX_REPORT.md) · [Remaining issues](REMAINING_ISSUES.md) · [Regression results](REGRESSION_TEST_REPORT.md) · [Production readiness](PRODUCTION_READINESS.md)')
console.log({original:10,new:5,verified:fixed,remaining:total-fixed,jest:jestStats,browser:browser?.stats??null})

