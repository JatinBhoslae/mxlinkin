# MXLinkin bug report

Confirmed findings below have an observed failure or a directly verifiable configuration inconsistency. Source-review risks are tracked separately until the relevant behavior has been verified. No application fixes were applied.

## QA-001 — Windows production build script stops before Next.js

- **Severity and status** — High, confirmed by command execution.
- **Feature and module** — Deployment, [package.json:11](../package.json#L11).
- **Reproduce** — Run `npm.cmd run build` in the Windows workspace.
- **Expected** — The production compiler starts.
- **Actual** — The npm script exits because `NEXT_DISABLE_ESLINT` is interpreted as a command.
- **Cause** — Inline environment assignment uses POSIX shell syntax in a script executed by Windows cmd.
- **Suggested fix** — Use `next build` as the portable script. Supply any needed environment settings through CI or the invoking shell. Verify on Windows and Linux.
- **Evidence** — DEP-01 in [Deployment readiness](DEPLOYMENT_READINESS.md).

## QA-002 — Playwright web server and base URL disagree with the development port

- **Severity and status** — Medium, confirmed configuration mismatch.
- **Feature and module** — QA automation, [playwright.config.ts:22](../playwright.config.ts#L22), [playwright.config.ts:74](../playwright.config.ts#L74), and [package.json:9](../package.json#L9).
- **Expected** — The readiness probe and Playwright browser target the development server's actual address.
- **Actual** — The configured command starts port 3069. Default browser and readiness addresses use port 3000. Setting `PLAYWRIGHT_TEST_BASE_URL` affects the browser address only.
- **Cause** — The port is independently hardcoded in multiple places.
- **Suggested fix** — Use one local base URL for both Playwright settings and derive the dev server port from the same configuration. Keep test writes gated to the verified synthetic environment.
- **Evidence** — DEP-04 in [Deployment readiness](DEPLOYMENT_READINESS.md).

## QA-003 — Existing API contract regression tests fail

- **Severity and status** — Medium, confirmed test failure. The equivalent production journeys remain unverified.
- **Feature and module** — API contract automation, [contract-conformance-smoke.test.ts:139](../__tests__/api/contract-conformance-smoke.test.ts#L139).
- **Reproduce** — Run the audited API Jest suite with the isolated, non-production process settings documented in the backend report.
- **Expected** — The mocked authenticated billing plan request returns HTTP 200 and reaches its persistence assertion.
- **Actual** — The test received HTTP 401 and stopped at the status assertion. Other failing suites are listed in the automated-results table.
- **Cause** — The test's mocked request or identity diverges from the handler's current authorization behavior. Whether the production path is affected requires a synthetic authenticated end-to-end run.
- **Suggested fix** — Align the test fixture with the actual Auth.js identity and authorization contract. Keep explicit coverage for both authorized and forbidden requests.
- **Evidence** — [Backend and API test report](BACKEND_API_TEST_REPORT.md).

## QA-004 — Repository-wide ESLint check fails

- **Severity and status** — Medium, confirmed by running ESLint across the workspace.
- **Feature and module** — Code quality gate, [eslint.config.mjs](../eslint.config.mjs).
- **Expected** — The lint check exits successfully.
- **Actual** — ESLint exits 1 with 878 errors and 808 warnings. One reported rule is `@typescript-eslint/no-explicit-any`.
- **Suggested fix** — Establish baseline ownership by rule and module. Resolve actionable errors in separate changes, then make the release lint command enforce the agreed baseline.
- **Evidence** — DEP-06 in [Deployment readiness](DEPLOYMENT_READINESS.md).

## QA-005 — Invalid recordings filter produces HTTP 500

- **Severity and status** — Medium, confirmed with real PostgreSQL and an injected synthetic session.
- **Feature and module** — Recordings query, [app/api/recordings/route.ts:21](../app/api/recordings/route.ts#L21).
- **Reproduce** — Call the recordings GET handler as a signed-in user with a malformed `streamId` filter.
- **Expected** — HTTP 400 with a field validation error.
- **Actual** — HTTP 500 and a generic response. Prisma reports P2023.
- **Cause** — The handler passes an unchecked query string to a PostgreSQL UUID field.
- **Suggested fix** — Validate `streamId` as a UUID and validate `streamType` against its supported values before issuing the query. Keep the existing owner scope and add regression checks.
- **Evidence** — HANDLER-08 in [Backend and API test report](BACKEND_API_TEST_REPORT.md).

## QA-006 — Installed Prisma client is behind the workspace schema

- **Severity and status** — Medium, confirmed in the audited workspace.
- **Feature and module** — Prisma artifact generation, [prisma/schema.prisma](../prisma/schema.prisma), [package.json](../package.json).
- **Expected** — The installed generated client exposes the models in the checked-in schema.
- **Actual** — Prisma reports 173 generated models while the schema defines 174. The generated client does not expose `ResumeDraft`. The resume runtime's raw SQL path still passed the fixture's owner-read and delete checks.
- **Cause** — The generated artifact predates the ResumeDraft model.
- **Suggested fix** — Regenerate Prisma Client in the deployment build and add a schema/client parity check before startup. Verify the fresh artifact in staging.
- **Evidence** — DB-06 in [Database test report](DATABASE_TEST_REPORT.md).

## QA-007 ? Full TypeScript check fails

- **Severity and status** ? High, confirmed by running `tsc --noEmit --incremental false`.
- **Expected** ? TypeScript completes with zero diagnostics.
- **Actual** ? Exit 2 with 34 diagnostics. The first errors include incompatible Auth.js session mocks in `__tests__/api/contacts-import-route.test.ts:23` and Prisma mock typing in `__tests__/api/video-process-route.test.ts:61`.
- **Suggested fix** ? Triage diagnostics by file and code. Start with explicitly typed session and Prisma mocks, then verify application diagnostics and run the compiler again.
- **Evidence** ? DEP-07 and [diagnostic locations](evidence/toolchain-summary.json).

## Source-review risks awaiting verification

| ID | Severity if confirmed | Module and evidence | Condition and suggested fix |
|---|---|---|---|
| QA-R01 | High | [Sign-in callback](../app/auth/signin/page.tsx#L80) and [navigation](../app/auth/signin/page.tsx#L97) | A query-supplied destination flows into client navigation after credential sign-in. Review the redirect boundary. Normalize and allow same-origin relative paths, falling back to the feed. No authenticated unsafe-navigation test was executed. |
| QA-R02 | High | [Broadcast room state](../app/api/streams/broadcast/route.ts#L12) | Room ownership, viewer presence and expiry are stored in process memory. Multi-worker routing or restarts can lose this state. Verify on staging with multiple workers and migrate room coordination to shared storage before scaling horizontally. |
| QA-R03 | High | [Recording storage](../lib/recording-storage.ts#L3) | Browser broadcast media is stored under the Node process working directory. Availability on another instance and survival across deploys depend on the host filesystem. Test restart and cross-worker retrieval and use shared durable storage where required. |
| QA-R04 | High | [Auth.js provider setup](../auth.ts#L70) | Email-based OAuth account linking is explicitly enabled. Review verification guarantees for each configured provider and require explicit authenticated linking if those guarantees are insufficient. Runtime OAuth checks require provider test accounts. |

Frequencies, impact and severity of production failures are unknown without the corresponding runtime verification. Review results and exact constraints in the linked reports before triage.
## December 13 current checkout audit

The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.

### CUR-SEC-01 Dependency release gate fails

- **Critical, confirmed dependency finding.** Run the read-only registry audit from the workspace. Expected no critical or high findings. Actual 8 critical and 26 high package findings. Affected configuration is package-lock.json. Plan patched dependency upgrades, review production reachability, rerun the registry audit, then run auth and API regressions.

### CUR-SEC-03 Database backups and environment backup are tracked

- **High, confirmed source-control exposure.** Run git ls-files for the two dump files, the SQL archive and .env.example.backup. The files are tracked. A redacted comparison found five matching nonempty secret-like configuration values. Credential validity and repository access were not tested. Confirm who had access, rotate any active exposed credentials, remove the artifacts from tracking, and coordinate history remediation with the repository owner.

### CUR-DEP-01 TypeScript fails on test mocks

- **High, confirmed.** Run tsc with no emit. The expected zero-diagnostic result fails at __tests__/api/contacts-import-route.test.ts:23 and other Auth.js and Prisma test mocks. Model the mocked session helper and Prisma methods with explicit test types, then rerun the compiler.

### CUR-DB-05 Jest fixture target lacks an isolation guard

- **High, confirmed.** Source evidence is __tests__/jobs.test.ts:35 and :53 plus Jest environment loading in jest.config.js. The suite created and cleaned up fixtures against the configured database on the first run. Expected an early refusal on any non-QA database. Add a shared preflight that verifies the actual server/database identity before allowing writes. Verify the gate with a mocked connection in CI.

### CUR-DB-07 Generated Prisma client lags the checked-in schema

- **Medium, confirmed locally.** Compare Prisma.dmmf.datamodel.models with the model declarations in prisma/schema.prisma. Expected 174 models. Actual 173, with ResumeDraft missing. Regenerate Prisma Client in a clean install and add a CI check for generated schema drift. Application runtime impact was not established.

### CUR-DEP-05 Playwright readiness port mismatch

- **Medium, confirmed by config review.** In playwright.config.ts the default base URL and readiness URL use 3000. The npm dev command in package.json uses 3069. Give the QA runner one dedicated isolated server URL and use it for launch and readiness.
## Fix verification update

See [Bug fix report](BUG_FIX_REPORT.md) for each original finding, implemented solution and verification outcome. See [remaining issues](REMAINING_ISSUES.md) for release blockers.
