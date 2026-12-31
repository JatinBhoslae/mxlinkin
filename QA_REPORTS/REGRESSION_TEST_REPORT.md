# Regression testing

| Check | Passed | Failed | Skipped or blocked | Evidence |
| --- | --- | --- | --- | --- |
| Jest suite | 365 | 1 | 7 | evidence/jest-release-fix.json |
| Isolated live auth, admin and resume API | 10 | 0 | 0 | evidence/auth-fix.json |
| Playwright full Chromium project | 0 | 0 | Blocked during QA server readiness or teardown | evidence/playwright-release-fix.json |
| Read-only Edge viewport smoke | 12 | 0 | 3 | evidence/browser-fix.json |
| Targeted retry after fixture and timeout changes | 18 | 0 | 0 | evidence/targeted-final-fix.json |
| Isolated performance suite retry | 23 | 0 | 0 | evidence/performance-test-retry.json |

| Scenario | Status | Observed |
| --- | --- | --- |
| Valid credentials and session | PASS | Owner session returned matching synthetic identity |
| Incorrect password | PASS | No user session |
| Separate user session | PASS | Second context returned its own synthetic identity |
| Ordinary account is denied admin statistics | PASS | HTTP 403 |
| Database-admin account can read administration statistics | PASS | HTTP 200 |
| Suspended QA account loses admin access | PASS | HTTP 401 |
| Create and open a profile resume | PASS | HTTP 201 then 200 |
| Second user reads an owner-only draft | PASS | HTTP 404 |
| Owner removes their synthetic draft | PASS | HTTP 200 then 404 |
| Sign out | PASS | Session user was cleared |

All write tests in this pass used the explicit QA database target. Full-suite attempts and targeted retries are reported separately. A timing assertion failed in one concurrent run and passed in isolation. The later full run had one company-review form timeout. The targeted run passed after that suite received an explicit 15-second timeout. Signed-out Edge smoke passed on all four widths after retrying the cold 375px checks. Selected runs used local Edge and mocked fonts. Firefox, WebKit, provider email/OAuth and complete application workflow coverage remain open.
