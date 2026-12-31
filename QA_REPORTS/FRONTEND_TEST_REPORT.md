# Frontend test report

Edge and Playwright anonymous local requests at 375, 768, 1024 and 1440px. The runner measures response status, visible body content, document overflow and uncaught page exceptions at the smoke checkpoint. External browser requests and browser mutations were intercepted. The separate isolated instance uses a local font fallback to avoid network access. This does not exercise all view states or authenticated workflows.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| IS-FE-375-1 | Frontend | / at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-2 | Frontend | /about at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-3 | Frontend | /auth/signin at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-4 | Frontend | /profile at 375px | Anonymous access redirects to sign-in | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-5 | Frontend | /settings at 375px | Anonymous access redirects to sign-in | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-6 | Frontend | /resume-builder at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /resume-builder, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-7 | Frontend | /streams at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /streams, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-8 | Frontend | /recordings at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /recordings, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-9 | Frontend | /messaging at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /messaging, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-10 | Frontend | /jobs at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /jobs, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-375-11 | Frontend | /admin at 375px | Anonymous access redirects to sign-in | HTTP 404, route /admin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-1 | Frontend | / at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-2 | Frontend | /about at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /about, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-3 | Frontend | /auth/signin at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /auth/signin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-4 | Frontend | /profile at 768px | Anonymous access redirects to sign-in | HTTP 404, route /auth/signin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-5 | Frontend | /settings at 768px | Anonymous access redirects to sign-in | HTTP 404, route /auth/signin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-6 | Frontend | /resume-builder at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /resume-builder, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-7 | Frontend | /streams at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /streams, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-8 | Frontend | /recordings at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /recordings, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-9 | Frontend | /messaging at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /messaging, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-10 | Frontend | /jobs at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /jobs, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-768-11 | Frontend | /admin at 768px | Anonymous access redirects to sign-in | HTTP 404, route /admin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-1 | Frontend | / at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-2 | Frontend | /about at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /about, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-3 | Frontend | /auth/signin at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /auth/signin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-4 | Frontend | /profile at 1024px | Anonymous access redirects to sign-in | HTTP 404, route /auth/signin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-5 | Frontend | /settings at 1024px | Anonymous access redirects to sign-in | HTTP 404, route /auth/signin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-6 | Frontend | /resume-builder at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /resume-builder, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-7 | Frontend | /streams at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /streams, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-8 | Frontend | /recordings at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /recordings, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-9 | Frontend | /messaging at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /messaging, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-10 | Frontend | /jobs at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 404, route /jobs, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1024-11 | Frontend | /admin at 1024px | Anonymous access redirects to sign-in | HTTP 404, route /admin, overflow 0px, uncaught errors 0 (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-1 | Frontend | / at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-2 | Frontend | /about at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-3 | Frontend | /auth/signin at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-4 | Frontend | /profile at 1440px | Anonymous access redirects to sign-in | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-5 | Frontend | /settings at 1440px | Anonymous access redirects to sign-in | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-6 | Frontend | /resume-builder at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-7 | Frontend | /streams at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-8 | Frontend | /recordings at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-9 | Frontend | /messaging at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-10 | Frontend | /jobs at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| IS-FE-1440-11 | Frontend | /admin at 1440px | Anonymous access redirects to sign-in | Error (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/browser-isolated.json |
| QA-FE-375-1 | Frontend | / at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /, overflow 0px, uncaught errors 0 | PASS | — | evidence/browser-copied.json |
| EDGE-01 | Frontend | Authenticated forms, multi-role navigation and error states | Verify inputs, permitted mutations, slow network and recovery | Anonymous smoke suite only. Authenticated navigation and interaction coverage pending. | NOT TESTED | ? |  |

## Full page workflows

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| PAGE-1 | Frontend | /streams/watch/[id] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/streams/watch/[id]/page.tsx |
| PAGE-2 | Frontend | /collections/[id]/followers | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/collections/[id]/followers/page.tsx |
| PAGE-3 | Frontend | /collections/[id] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/collections/[id]/page.tsx |
| PAGE-4 | Frontend | /collections | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/collections/page.tsx |
| PAGE-5 | Frontend | /polls | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/polls/page.tsx |
| PAGE-6 | Frontend | /surveys/[surveyId]/analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/surveys/[surveyId]/analytics/page.tsx |
| PAGE-7 | Frontend | /surveys/[surveyId]/take | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/surveys/[surveyId]/take/page.tsx |
| PAGE-8 | Frontend | /surveys/create | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/(dashboard)/surveys/create/page.tsx |
| PAGE-9 | Frontend | /about | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/about/page.tsx |
| PAGE-10 | Frontend | /accessibility | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/accessibility/page.tsx |
| PAGE-11 | Frontend | /admin/activity | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/activity/page.tsx |
| PAGE-12 | Frontend | /admin/analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/analytics/page.tsx |
| PAGE-13 | Frontend | /admin/appeals | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/appeals/page.tsx |
| PAGE-14 | Frontend | /admin/badges | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/badges/page.tsx |
| PAGE-15 | Frontend | /admin/companies | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/companies/page.tsx |
| PAGE-16 | Frontend | /admin/content | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/content/page.tsx |
| PAGE-17 | Frontend | /admin/ip-bans | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/ip-bans/page.tsx |
| PAGE-18 | Frontend | /admin/jobs | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/jobs/page.tsx |
| PAGE-19 | Frontend | /admin/logs | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/logs/page.tsx |
| PAGE-20 | Frontend | /admin/moderation | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/moderation/page.tsx |
| PAGE-21 | Frontend | /admin/moderation/settings | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/moderation/settings/page.tsx |
| PAGE-22 | Frontend | /admin | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/admin/page.tsx |
| PAGE-23 | Frontend | /admin/plans | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/plans/page.tsx |
| PAGE-24 | Frontend | /admin/reports | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/reports/page.tsx |
| PAGE-25 | Frontend | /admin/settings | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/settings/page.tsx |
| PAGE-26 | Frontend | /admin/subscriptions | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/subscriptions/page.tsx |
| PAGE-27 | Frontend | /admin/users | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/users/page.tsx |
| PAGE-28 | Frontend | /admin/verification | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/admin/verification/page.tsx |
| PAGE-29 | Frontend | /ai/assistant | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/ai/assistant/page.tsx |
| PAGE-30 | Frontend | /analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/analytics/page.tsx |
| PAGE-31 | Frontend | /appeals | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/appeals/page.tsx |
| PAGE-32 | Frontend | /applications | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/applications/page.tsx |
| PAGE-33 | Frontend | /articles/[id] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/articles/[id]/page.tsx |
| PAGE-34 | Frontend | /articles/create | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/articles/create/page.tsx |
| PAGE-35 | Frontend | /articles/featured | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/articles/featured/page.tsx |
| PAGE-36 | Frontend | /articles/my-articles | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/articles/my-articles/page.tsx |
| PAGE-37 | Frontend | /articles | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/articles/page.tsx |
| PAGE-38 | Frontend | /auth/error | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/auth/error/page.tsx |
| PAGE-39 | Frontend | /auth/forgot-password | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/auth/forgot-password/page.tsx |
| PAGE-40 | Frontend | /auth/reset-password | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/auth/reset-password/page.tsx |
| PAGE-41 | Frontend | /auth/signin | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/auth/signin/page.tsx |
| PAGE-42 | Frontend | /auth/signup | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/auth/signup/page.tsx |
| PAGE-43 | Frontend | /auth/verify | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/auth/verify/page.tsx |
| PAGE-44 | Frontend | /billing | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/billing/page.tsx |
| PAGE-45 | Frontend | /blog | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/blog/page.tsx |
| PAGE-46 | Frontend | /calls | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/calls/page.tsx |
| PAGE-47 | Frontend | /careers | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/careers/page.tsx |
| PAGE-48 | Frontend | /communities | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/communities/page.tsx |
| PAGE-49 | Frontend | /community | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/community/page.tsx |
| PAGE-50 | Frontend | /companies/[id]/culture | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/companies/[id]/culture/page.tsx |
| PAGE-51 | Frontend | /companies/[id] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/companies/[id]/page.tsx |
| PAGE-52 | Frontend | /companies/[id]/reviews | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/companies/[id]/reviews/page.tsx |
| PAGE-53 | Frontend | /companies/compare | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/companies/compare/page.tsx |
| PAGE-54 | Frontend | /companies/create | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/companies/create/page.tsx |
| PAGE-55 | Frontend | /companies | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/companies/page.tsx |
| PAGE-56 | Frontend | /company/analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/company/analytics/page.tsx |
| PAGE-57 | Frontend | /company | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/company/page.tsx |
| PAGE-58 | Frontend | /content/documents | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/content/documents/page.tsx |
| PAGE-59 | Frontend | /content | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/content/page.tsx |
| PAGE-60 | Frontend | /content/polls | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/content/polls/page.tsx |
| PAGE-61 | Frontend | /content/video | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/content/video/page.tsx |
| PAGE-62 | Frontend | /cookie-policy | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/cookie-policy/page.tsx |
| PAGE-63 | Frontend | /copyright | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/copyright/page.tsx |
| PAGE-64 | Frontend | /courses/[courseId]/live | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/courses/[courseId]/live/page.tsx |
| PAGE-65 | Frontend | /courses/[courseId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/courses/[courseId]/page.tsx |
| PAGE-66 | Frontend | /courses | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/courses/page.tsx |
| PAGE-67 | Frontend | /creator/analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/creator/analytics/page.tsx |
| PAGE-68 | Frontend | /creator/mode | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/creator/mode/page.tsx |
| PAGE-69 | Frontend | /dashboard | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/dashboard/page.tsx |
| PAGE-70 | Frontend | /events/[eventId]/live | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/events/[eventId]/live/page.tsx |
| PAGE-71 | Frontend | /events/[eventId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/events/[eventId]/page.tsx |
| PAGE-72 | Frontend | /events/create | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/events/create/page.tsx |
| PAGE-73 | Frontend | /events | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/events/page.tsx |
| PAGE-74 | Frontend | /feed/[postId]/edit | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/[postId]/edit/page.tsx |
| PAGE-75 | Frontend | /feed/[postId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/[postId]/page.tsx |
| PAGE-76 | Frontend | /feed/compose | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/compose/page.tsx |
| PAGE-77 | Frontend | /feed/hashtag/[hashtag] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/hashtag/[hashtag]/page.tsx |
| PAGE-78 | Frontend | /feed | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/page.tsx |
| PAGE-79 | Frontend | /feed/posts/[postId]/insights | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/posts/[postId]/insights/page.tsx |
| PAGE-80 | Frontend | /feed/scheduled | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/feed/scheduled/page.tsx |
| PAGE-81 | Frontend | /games/[slug] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/games/[slug]/page.tsx |
| PAGE-82 | Frontend | /games | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/games/page.tsx |
| PAGE-83 | Frontend | /groups/[groupId]/events | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/groups/[groupId]/events/page.tsx |
| PAGE-84 | Frontend | /groups/[groupId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/groups/[groupId]/page.tsx |
| PAGE-85 | Frontend | /groups/create | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/groups/create/page.tsx |
| PAGE-86 | Frontend | /groups/invite/[code] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/groups/invite/[code]/page.tsx |
| PAGE-87 | Frontend | /groups/invite | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/groups/invite/page.tsx |
| PAGE-88 | Frontend | /groups | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/groups/page.tsx |
| PAGE-89 | Frontend | /hashtags/discover | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/hashtags/discover/page.tsx |
| PAGE-90 | Frontend | /hashtags/following | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/hashtags/following/page.tsx |
| PAGE-91 | Frontend | /hashtags | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/hashtags/page.tsx |
| PAGE-92 | Frontend | /help | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/help/page.tsx |
| PAGE-93 | Frontend | /integrations | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/integrations/page.tsx |
| PAGE-94 | Frontend | /jobs/[jobId]/applicants | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/[jobId]/applicants/page.tsx |
| PAGE-95 | Frontend | /jobs/[jobId]/assessment/[quizId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/[jobId]/assessment/[quizId]/page.tsx |
| PAGE-96 | Frontend | /jobs/[jobId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/[jobId]/page.tsx |
| PAGE-97 | Frontend | /jobs/alerts | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/alerts/page.tsx |
| PAGE-98 | Frontend | /jobs/applications/[id] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/applications/[id]/page.tsx |
| PAGE-99 | Frontend | /jobs/interviews | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/interviews/page.tsx |
| PAGE-100 | Frontend | /jobs | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/jobs/page.tsx |
| PAGE-101 | Frontend | /jobs/post | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/post/page.tsx |
| PAGE-102 | Frontend | /jobs/preferences | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/preferences/page.tsx |
| PAGE-103 | Frontend | /jobs/saved | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/jobs/saved/page.tsx |
| PAGE-104 | Frontend | /learning/[courseId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/learning/[courseId]/page.tsx |
| PAGE-105 | Frontend | /learning/certificates | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/learning/certificates/page.tsx |
| PAGE-106 | Frontend | /learning/courses | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/learning/courses/page.tsx |
| PAGE-107 | Frontend | /learning/create | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/learning/create/page.tsx |
| PAGE-108 | Frontend | /learning | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/learning/page.tsx |
| PAGE-109 | Frontend | /learning/paths | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/learning/paths/page.tsx |
| PAGE-110 | Frontend | /marketing | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/marketing/page.tsx |
| PAGE-111 | Frontend | /media-library | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/media-library/page.tsx |
| PAGE-112 | Frontend | /mentions | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/mentions/page.tsx |
| PAGE-113 | Frontend | /messages/[recipientId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/messages/[recipientId]/page.tsx |
| PAGE-114 | Frontend | /messages | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/messages/page.tsx |
| PAGE-115 | Frontend | /messaging/[conversationId]/video-call | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/messaging/[conversationId]/video-call/page.tsx |
| PAGE-116 | Frontend | /messaging | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/messaging/page.tsx |
| PAGE-117 | Frontend | /messaging/templates | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/messaging/templates/page.tsx |
| PAGE-118 | Frontend | /network/connections | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/connections/page.tsx |
| PAGE-119 | Frontend | /network/find-alumni | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/find-alumni/page.tsx |
| PAGE-120 | Frontend | /network/followers | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/followers/page.tsx |
| PAGE-121 | Frontend | /network/following | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/following/page.tsx |
| PAGE-122 | Frontend | /network/insights | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/insights/page.tsx |
| PAGE-123 | Frontend | /network/interests | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/interests/page.tsx |
| PAGE-124 | Frontend | /network/invitations | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/invitations/page.tsx |
| PAGE-125 | Frontend | /network/newsletters | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/newsletters/page.tsx |
| PAGE-126 | Frontend | /network | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/page.tsx |
| PAGE-127 | Frontend | /network/pages | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/pages/page.tsx |
| PAGE-128 | Frontend | /network/people-you-may-know | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/network/people-you-may-know/page.tsx |
| PAGE-129 | Frontend | /newsletters | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/newsletters/page.tsx |
| PAGE-130 | Frontend | /notifications | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/notifications/page.tsx |
| PAGE-131 | Frontend | /notifications/smart | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/notifications/smart/page.tsx |
| PAGE-132 | Frontend | /offline | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/offline/page.tsx |
| PAGE-133 | Frontend | /onboarding | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/onboarding/page.tsx |
| PAGE-134 | Frontend | / | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/page.tsx |
| PAGE-135 | Frontend | /pages | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/pages/page.tsx |
| PAGE-136 | Frontend | /premium/canceled | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/premium/canceled/page.tsx |
| PAGE-137 | Frontend | /premium/inmail | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/premium/inmail/page.tsx |
| PAGE-138 | Frontend | /premium | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/premium/page.tsx |
| PAGE-139 | Frontend | /premium/success | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/premium/success/page.tsx |
| PAGE-140 | Frontend | /premium/who-viewed | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/premium/who-viewed/page.tsx |
| PAGE-141 | Frontend | /press | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/press/page.tsx |
| PAGE-142 | Frontend | /privacy-center | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/privacy-center/page.tsx |
| PAGE-143 | Frontend | /privacy | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/privacy/page.tsx |
| PAGE-144 | Frontend | /profile/[userId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/[userId]/page.tsx |
| PAGE-145 | Frontend | /profile/[userId]/recommendations | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/[userId]/recommendations/page.tsx |
| PAGE-146 | Frontend | /profile/activity | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/activity/page.tsx |
| PAGE-147 | Frontend | /profile/analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/analytics/page.tsx |
| PAGE-148 | Frontend | /profile/badges | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/badges/page.tsx |
| PAGE-149 | Frontend | /profile/certifications | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/certifications/page.tsx |
| PAGE-150 | Frontend | /profile/edit/about | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/edit/about/page.tsx |
| PAGE-151 | Frontend | /profile/edit/education | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/edit/education/page.tsx |
| PAGE-152 | Frontend | /profile/edit/experience | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/edit/experience/page.tsx |
| PAGE-153 | Frontend | /profile/edit | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/edit/page.tsx |
| PAGE-154 | Frontend | /profile/edit/skills | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/edit/skills/page.tsx |
| PAGE-155 | Frontend | /profile/endorsements | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/endorsements/page.tsx |
| PAGE-156 | Frontend | /profile/honors | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/honors/page.tsx |
| PAGE-157 | Frontend | /profile/languages | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/languages/page.tsx |
| PAGE-158 | Frontend | /profile | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/profile/page.tsx |
| PAGE-159 | Frontend | /profile/patents | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/patents/page.tsx |
| PAGE-160 | Frontend | /profile/posts/[postId]/analytics | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/posts/[postId]/analytics/page.tsx |
| PAGE-161 | Frontend | /profile/projects | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/projects/page.tsx |
| PAGE-162 | Frontend | /profile/publications | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/publications/page.tsx |
| PAGE-163 | Frontend | /profile/saved | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/saved/page.tsx |
| PAGE-164 | Frontend | /profile/sections/add | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/sections/add/page.tsx |
| PAGE-165 | Frontend | /profile/sections/reorder | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/sections/reorder/page.tsx |
| PAGE-166 | Frontend | /profile/volunteer | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profile/volunteer/page.tsx |
| PAGE-167 | Frontend | /profiles/[userId] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/profiles/[userId]/page.tsx |
| PAGE-168 | Frontend | /pulse | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/pulse/page.tsx |
| PAGE-169 | Frontend | /recommendations/ai | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recommendations/ai/page.tsx |
| PAGE-170 | Frontend | /recommendations/given | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recommendations/given/page.tsx |
| PAGE-171 | Frontend | /recommendations | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recommendations/page.tsx |
| PAGE-172 | Frontend | /recommendations/requests | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recommendations/requests/page.tsx |
| PAGE-173 | Frontend | /recordings | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/recordings/page.tsx |
| PAGE-174 | Frontend | /recruiter/candidates | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recruiter/candidates/page.tsx |
| PAGE-175 | Frontend | /recruiter | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recruiter/page.tsx |
| PAGE-176 | Frontend | /recruiter/search | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/recruiter/search/page.tsx |
| PAGE-177 | Frontend | /resume-builder | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/resume-builder/page.tsx |
| PAGE-178 | Frontend | /safety | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/safety/page.tsx |
| PAGE-179 | Frontend | /salary/insights | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/salary/insights/page.tsx |
| PAGE-180 | Frontend | /salary | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/salary/page.tsx |
| PAGE-181 | Frontend | /sales/insights | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/insights/page.tsx |
| PAGE-182 | Frontend | /sales/leads | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/leads/page.tsx |
| PAGE-183 | Frontend | /sales/leads/search | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/leads/search/page.tsx |
| PAGE-184 | Frontend | /sales | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/page.tsx |
| PAGE-185 | Frontend | /sales/recommendations | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/recommendations/page.tsx |
| PAGE-186 | Frontend | /sales/settings/crm | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/settings/crm/page.tsx |
| PAGE-187 | Frontend | /sales/signals | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/signals/page.tsx |
| PAGE-188 | Frontend | /sales/team | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/sales/team/page.tsx |
| PAGE-189 | Frontend | /saved | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/saved/page.tsx |
| PAGE-190 | Frontend | /schedule-posts | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/schedule-posts/page.tsx |
| PAGE-191 | Frontend | /search/advanced | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/search/advanced/page.tsx |
| PAGE-192 | Frontend | /search/content | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/search/content/page.tsx |
| PAGE-193 | Frontend | /search | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/search/page.tsx |
| PAGE-194 | Frontend | /search/people | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/search/people/page.tsx |
| PAGE-195 | Frontend | /search/saved | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/search/saved/page.tsx |
| PAGE-196 | Frontend | /services | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/services/page.tsx |
| PAGE-197 | Frontend | /settings/account | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/account/page.tsx |
| PAGE-198 | Frontend | /settings/billing | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/billing/page.tsx |
| PAGE-199 | Frontend | /settings/language | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/language/page.tsx |
| PAGE-200 | Frontend | /settings/notifications | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/notifications/page.tsx |
| PAGE-201 | Frontend | /settings | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/settings/page.tsx |
| PAGE-202 | Frontend | /settings/preferences | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/preferences/page.tsx |
| PAGE-203 | Frontend | /settings/privacy | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/privacy/page.tsx |
| PAGE-204 | Frontend | /settings/security/2fa | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/security/2fa/page.tsx |
| PAGE-205 | Frontend | /settings/security | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/settings/security/page.tsx |
| PAGE-206 | Frontend | /skills/[id] | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/skills/[id]/page.tsx |
| PAGE-207 | Frontend | /skills/assessments | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/skills/assessments/page.tsx |
| PAGE-208 | Frontend | /skills/endorsements | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/skills/endorsements/page.tsx |
| PAGE-209 | Frontend | /skills/my-skills | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/skills/my-skills/page.tsx |
| PAGE-210 | Frontend | /skills | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/skills/page.tsx |
| PAGE-211 | Frontend | /streams | Complete page and interactive workflows pass | Anonymous browser smoke documented separately. Full interaction and authorized journey pending. | NOT TESTED | — | app/streams/page.tsx |
| PAGE-212 | Frontend | /talent | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/talent/page.tsx |
| PAGE-213 | Frontend | /terms | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/terms/page.tsx |
| PAGE-214 | Frontend | /transparency | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/transparency/page.tsx |
| PAGE-215 | Frontend | /trending | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/trending/page.tsx |
| PAGE-216 | Frontend | /workshops | Complete page and interactive workflows pass | Route inventoried. No linked browser execution. | NOT TESTED | — | app/workshops/page.tsx |
## December 13 current checkout audit

The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| FE-375-1 | Frontend | /search/people at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-375-2 | Frontend | /feed at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-375-3 | Frontend | / at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-375-4 | Frontend | /about at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /about, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-5 | Frontend | /auth/signin at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-6 | Frontend | /profile at 375px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-7 | Frontend | /settings at 375px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-8 | Frontend | /resume-builder at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /resume-builder, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-9 | Frontend | /streams at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /streams, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-10 | Frontend | /recordings at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /recordings, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-11 | Frontend | /messaging at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-12 | Frontend | /jobs at 375px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /jobs, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-375-13 | Frontend | /admin at 375px | Anonymous access redirects to sign-in | HTTP 200, route /admin, overflow 0px, uncaught errors 0 | FAIL | Medium | evidence/browser-current.json |
| FE-768-1 | Frontend | /search/people at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-768-2 | Frontend | /feed at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-768-3 | Frontend | / at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-768-4 | Frontend | /about at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-768-5 | Frontend | /auth/signin at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-768-6 | Frontend | /profile at 768px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-7 | Frontend | /settings at 768px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-8 | Frontend | /resume-builder at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /resume-builder, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-9 | Frontend | /streams at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /streams, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-10 | Frontend | /recordings at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /recordings, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-11 | Frontend | /messaging at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-12 | Frontend | /jobs at 768px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /jobs, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-768-13 | Frontend | /admin at 768px | Anonymous access redirects to sign-in | HTTP 200, route /admin, overflow 0px, uncaught errors 0 | FAIL | Medium | evidence/browser-current.json |
| FE-1024-1 | Frontend | /search/people at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /search/people, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-2 | Frontend | /feed at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /feed, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-3 | Frontend | / at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-1024-4 | Frontend | /about at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | TimeoutError | BLOCKED | â€” | evidence/browser-current.json |
| FE-1024-5 | Frontend | /auth/signin at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-6 | Frontend | /profile at 1024px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-7 | Frontend | /settings at 1024px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-8 | Frontend | /resume-builder at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /resume-builder, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-9 | Frontend | /streams at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /streams, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-10 | Frontend | /recordings at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /recordings, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-11 | Frontend | /messaging at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-12 | Frontend | /jobs at 1024px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /jobs, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1024-13 | Frontend | /admin at 1024px | Anonymous access redirects to sign-in | HTTP 200, route /admin, overflow 0px, uncaught errors 0 | FAIL | Medium | evidence/browser-current.json |
| FE-1440-1 | Frontend | /search/people at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /search/people, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-2 | Frontend | /feed at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /feed, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-3 | Frontend | / at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-4 | Frontend | /about at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /about, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-5 | Frontend | /auth/signin at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-6 | Frontend | /profile at 1440px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-7 | Frontend | /settings at 1440px | Anonymous access redirects to sign-in | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-8 | Frontend | /resume-builder at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /resume-builder, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-9 | Frontend | /streams at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /streams, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-10 | Frontend | /recordings at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /recordings, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-11 | Frontend | /messaging at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /auth/signin, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-12 | Frontend | /jobs at 1440px | Page or sign-in gate renders without viewport overflow or uncaught errors | HTTP 200, route /jobs, overflow 0px, uncaught errors 0 | PASS | â€” | evidence/browser-current.json |
| FE-1440-13 | Frontend | /admin at 1440px | Anonymous access redirects to sign-in | HTTP 200, route /admin, overflow 0px, uncaught errors 0 | FAIL | Medium | evidence/browser-current.json |
| CUR-ADMIN-375 | Frontend | /admin hydrated redirect at 375px | Anonymous session is redirected to sign-in | Redirected to sign-in after hydration | PASS |  | evidence/admin-current.json |
| CUR-ADMIN-768 | Frontend | /admin hydrated redirect at 768px | Anonymous session is redirected to sign-in | Redirected to sign-in after hydration | PASS |  | evidence/admin-current.json |
| CUR-ADMIN-1024 | Frontend | /admin hydrated redirect at 1024px | Anonymous session is redirected to sign-in | Redirected to sign-in after hydration | PASS |  | evidence/admin-current.json |
| CUR-ADMIN-1440 | Frontend | /admin hydrated redirect at 1440px | Anonymous session is redirected to sign-in | Redirected to sign-in after hydration | PASS |  | evidence/admin-current.json |

The browser checks cover page rendering and viewport overflow. Form submissions, accessibility conformance, authenticated navigation, cross-browser testing, and media interactions still require dedicated runs.
