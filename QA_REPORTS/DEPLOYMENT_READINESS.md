# Deployment readiness

The package build command uses POSIX inline assignment and was tested on Windows. A separate direct Next CLI run captures available build evidence. Auth, storage, streaming, workers and payment/email services require staging verification before deployment. The host must support a compatible Node.js process, a reverse proxy with WebSocket upgrades, durable shared media storage and PostgreSQL connectivity. cPanel compatibility requires a staging deployment on the intended host. No deployment was performed.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| DEP-01 | Deployment | Windows package build | Next production build starts | cmd reported NEXT_DISABLE_ESLINT is not recognized | FAIL | High | package.json:11 |
| DEP-02 | Deployment | Direct Next production build with webpack | Production artifact created | Compiler logged ETIMEDOUT during build; the attempt was stopped without a verified artifact | BLOCKED | ? | evidence/toolchain-summary.json |
| DEP-03 | Deployment | Production startup and live hosting validation | Production build starts and serves pages | Requires a successful verified build and staging configuration | BLOCKED | ? |  |
| DEP-04 | Deployment | Default Playwright web-server configuration | Playwright probes the configured dev server | Development uses port 3069. Playwright readiness probes port 3000. | FAIL | Medium | playwright.config.ts:74; package.json:9 |
| DEP-05 | Deployment | cPanel deployment readiness | Target Node, DB and WebSocket setup verified | No cPanel staging runtime supplied | BLOCKED | ? |  |
| DEP-06 | Deployment | Repository ESLint | ESLint exits successfully | Exit 1. 878 errors, 808 warnings, 1686 total. | FAIL | Medium | evidence/toolchain-summary.json |
| DEP-07 | Deployment | Full TypeScript type check | tsc --noEmit --incremental false completes with no diagnostics | Exit 2. 34 TypeScript diagnostics captured. | FAIL | High | evidence/toolchain-summary.json |
## December 13 current checkout audit

The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| CUR-DEP-01 | Deployment | TypeScript | Zero diagnostics | Compiler failed on Auth.js and Prisma mocks | FAIL | High | __tests__/api/contacts-import-route.test.ts:23 |
| CUR-DEP-02 | Deployment | ESLint on app and test roots | Zero lint errors | 852 errors and 797 warnings | FAIL | Medium | evidence/lint-current.json |
| CUR-DEP-03 | Deployment | Production compilation | Successful build | Initial run reported EACCES fetching fonts and was stopped. An isolated network-enabled build reached webpack and timed out after 150 seconds. No verified production artifact. | BLOCKED | High | Next.js webpack build output |
| CUR-DEP-04 | Deployment | Production-mode startup | Fresh production artifact serves requests | Fresh artifact unavailable | BLOCKED |  | Depends on CUR-DEP-03 |
| CUR-DEP-05 | Deployment | Playwright config alignment | Runner probes actual web server port | 75 cases discovered. Runner probes port 3000 while npm run dev uses 3069 | FAIL | Medium | playwright.config.ts and package.json |

The earlier Windows inline assignment issue refers to the older package script. The current script uses cross-env. cPanel and production hosting are unverified. Next.js runtime features require a compatible Node host and PostgreSQL connectivity.
