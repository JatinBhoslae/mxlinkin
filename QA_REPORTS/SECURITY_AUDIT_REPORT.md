# Security audit report

Scope includes defensive source inspection and normal anonymous requests to localhost. No intrusive payloads, live credential exposure, external target testing, payment, email or real-account mutations were used. Registry advisory data was unavailable under the execution environment.

The local proxy sets response protections and selected redirects. Per-handler authentication, role checks, upload validation, password handling, session handling and delegation must be evaluated at their own boundaries. Static signals are documented in [Bug report](BUG_REPORT.md).

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| SEC-01 | Security | Read-only dependency advisory audit | Registry returns an advisory inventory | npm audit registry request failed in this environment | BLOCKED | ? | npm audit --json --fetch-retries=0 |
| SEC-02 | Security | Tracked environment files | Repository tracks configuration samples only | Only .env.example and .env.example.backup appeared in the tracked environment file list. Values were not exported. | PASS | ? | git ls-files .env* |
| SEC-03 | Security | Comprehensive authenticated role and ownership checks | Cross-user read and mutation permissions are verified | Requires account fixtures and an isolated application runtime | BLOCKED | ? |  |
| SEC-04 | Security | Security controls source checklist | Review validation, auth, session, logging, redirects, and headers | Partial static review. Comprehensive control coverage pending. | NOT TESTED | ? | BUG_REPORT.md |
| QA-API-3 | API | GET /api/recordings without session | HTTP 401 | HTTP 401 | PASS | — | evidence/http-copied.json |
| QA-API-5 | API | GET /api/auth/session without session | HTTP 200 | HTTP 200 | PASS | — | evidence/http-copied.json |
## December 13 current checkout audit

The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| CUR-SEC-01 | Security | Registry advisory gate | No critical or high dependency findings | 79 package findings, including 8 critical, 26 high, 43 moderate, 2 low | FAIL | Critical | npm audit --json |
| CUR-SEC-03 | Security | Sensitive files in Git index | Database backup artifacts and active secrets stay outside version control | Three backup artifacts and .env.example.backup are tracked. Five nonempty secret-like config fields match active local values | FAIL | High | git ls-files and redacted value comparison |
| CUR-SEC-02 | Security | Provider and payment integration security | Verify sandbox provider flows | Provider credentials and mocks unavailable for full workflows | BLOCKED |  | Historical feature inventory and current coverage |

The live registry result supersedes the offline advisory count. Findings count affected packages and can overlap advisory IDs. Application exploitability was not established. Prioritize production dependency paths, including Auth.js and Next.js. Review ownership, privacy, uploads and session handling defensively. No exploit payloads were developed or executed.
