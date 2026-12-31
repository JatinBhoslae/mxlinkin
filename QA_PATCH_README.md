# MXLinkin — local QA remediation candidate

This package is based on the company-provided `mxlinkin-web-dev.zip`. It contains source-level changes, not a production-ready or fully verified release. No company database dump, local `.env`, credentials, user uploads, generated build archives, or installed dependencies are included in the patch. Keep all code in the company-authorized repository.

## Apply the overlay to the existing local project (recommended)

1. Stop the Next.js development server with Ctrl+C. Keep PostgreSQL 18 running on port 55432. Back up the working directory and the database, and review the patch in an authorized Git branch. Do not replace your existing `.env`, existing uploads, or local database.
2. Unzip `MXLinkin_QA_Fixes_Patch.zip` into the existing project root (`~/Downloads/mxlinkin-web-dev` on the supplied Mac setup). It contains modified/new files only. The full-source archive is also available if a separate fresh source folder is preferred.
3. The new privacy-preference storage and personal text drafts need an additive SQL migration. For this restored database, apply only the new migration after taking a backup (do not blindly replay old migrations or run `prisma db push/reset`).

```sh
cd ~/Downloads/mxlinkin-web-dev
export PATH="$(brew --prefix postgresql@18)/bin:$PATH"
pg_isready -h 127.0.0.1 -p 55432
# Backup stays local; do not commit or share it.
pg_dump -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -Fc -f "$HOME/mxlinkin-before-qa-fixes.dump"
psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261231090000_mxlinkin_qa_preferences/migration.sql
psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 -c 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "PersonalPostDraft" TO mxlinkin;'
export PATH="$(brew --prefix node@24)/bin:$PATH"
npx prisma generate
npm run dev
```

The SQL is additive and idempotent; it does not delete existing records. Use the local PostgreSQL administrator password when prompted. Existing dependencies can be reused; if using a fresh source folder, copy the existing local `.env` securely and run `npm ci` first. Verify the authorized DB user can access the new table. Do not run the existing automated suites against the supplied database until their safety configuration is reviewed.

## Status by original QA finding

These are **code changes pending local regression testing**, not verified fixes. IDs refer to the original conversation; the final sequential Excel numbering is shown separately.

| Excel ID | Original ID | Changes / limits |
|---|---|---|
| BUG-001 | BUG-001 | Fixed conflicting global OS dark-mode foreground for the light application. Test forms in both OS modes. |
| BUG-002 | BUG-002 | Onboarding file chooser, authenticated image upload, preview and error feedback; restricted allowed image types and checked file signatures. |
| BUG-003 | BUG-003 | Education onboarding form, remove option, transactional persistence. |
| BUG-004 | BUG-004 | Skills show selected state and can be deselected. |
| BUG-005 | BUG-005 | Searchable selectable interest topics; saved as hashtag follows. Feed personalization based on those follows remains to be verified. |
| BUG-006 | BUG-006 | Required experience date fields, current-role handling and remove option; correct onboarding payload. |
| BUG-007 | BUG-007 | Shared date validation for create/update education, experience, certifications, projects, volunteering and events; future founding year and birthday checks. Not an audit of every date field in the repository. |
| BUG-008 | BUG-009 | Removed clipping on notifications list. Test last row with several viewport sizes. |
| BUG-009 | BUG-010 | Added missing authenticated PATCH, wired existing bulk read API and badge refresh. |
| BUG-010 | BUG-011 | Structured validation for phone, birthday, website, founding year, common image-link errors, and skill/language catalogs. The catalog is finite and requires product approval/expansion; arbitrary external image bytes are not verified. Other input routes need review. Free-text fields remain free text. |
| BUG-011 | BUG-013 | Education, experience and skill editor load and persist real records; endorsed skills cannot be renamed to unrelated skills. |
| BUG-012 | BUG-014 | Own-profile More replaced with working Resources menu (basic actions). Other-member More menu and full parity are not implemented. |
| BUG-013 | BUG-017 | Article submission no longer rejects valid content solely because a client session ID is absent; relies on existing server authentication and displays actual error. Runtime cause needs recheck. |
| BUG-014 | BUG-018 | Privacy/advertising preference storage added; security 2FA button routes to actual configuration instead of fake toggle. Enforcement remains separate and incomplete. Other settings tabs require separate checks. |
| BUG-015 | BUG-019 | Notification post routes point to existing feed detail; legacy /posts/[id] redirect added; detail checks PRIVATE/CONNECTIONS visibility. |
| BUG-016 | BUG-020 | Company home loads actual company posts and engagement rather than hardcoded data. |
| BUG-017 | BUG-021 | People You May Know now calls the real connection request API, with error handling. |
| BUG-018 | BUG-022 | Saved Items fetches saved jobs as well as posts; unsaving jobs calls existing API. |
| BUG-019 | BUG-023 | Company People uses real members who list current employment by company name, with real connection status and actions; self-reported employment is not workplace verification. |
| BUG-020 | BUG-024 | Company Jobs fetches actual OPEN CompanyJob records and applicant counts. CompanyJob listings are distinct from regular Job records; cards display real data without fake application links. |

## Feature gaps

| ID | Status / limits |
|---|---|
| GAP-001 | Starter city/location suggestions on onboarding, profile edit and experience forms. Not a complete global geographic database. |
| GAP-002 | Starter job titles and real company directory suggestions. Does not create a relational company-employment link. |
| GAP-003 | Accepted connection count in profile (500+ cap and existing sharing preference). |
| GAP-004 | Dynamic skill catalog suggestions and real persistence; catalog needs approval and expansion. |
| GAP-005 | Direct image upload for company creation and edit via existing authenticated upload API; check preview/rendering locally. |
| GAP-006 | **Not completed:** preferences persist, but privacy enforcement must be consistently applied to profile, search, feed, activity, messaging, API and media access. Do not represent preferences as enforced. |
| GAP-007 | Basic Resources menu with Saved Items, Activity, browser Print/Save PDF and Copy profile link. Full LinkedIn options (send in message, About this member, dedicated PDF layout) remain incomplete. |
| GAP-008 | One user-scoped server-stored personal text draft with visibility; save/resume/delete. Media/schedules, multiple drafts and automatic deletion on publish are not implemented. |
| GAP-009 | **Not completed:** collaborative posts require invitations, consent, authorization, shared attribution, and integration across all feed/read paths. |
| GAP-010 | Create a post link from own profile Activity to the existing composer. |

## Required regression checks

- Create two authorized test accounts and finish onboarding with photo, experience, education, skills and topics. Reopen profile and check saved records.
- Verify all date-bearing modules reject reversed dates and events reject past start times. Verify normal valid values still save. Check representative invalid phone/language/skill fields and valid regional values.
- Send requests via People You May Know and company People; verify receiver gets the request and the sender sees persistent status. Test messaging between authorized test users.
- Like/comment, open notification, mark individual/all read, refresh badge and open last dropdown. Test cross-account notification ownership.
- Create a company with no posts/jobs; check empty states; create authorized records and verify actual counts. Upload logo/banner and refresh.
- Edit/delete existing profile records; verify across refresh and profile views. Save and unsave jobs and posts.
- Save draft, submit for review and publish articles. Verify useful auth/validation errors and correct server-side data.
- Change privacy/advertising values, save and refresh. Privacy enforcement is **not complete**; do not use this build with real personal data as a privacy guarantee.
- Save/resume/delete a text draft; verify accounts cannot see each other's drafts. Test profile Resources/Activity and suggestions.
- Agora, Stripe and Twilio are not configured and not tested. Use company-authorized sandbox credentials only.

## Verification performed in the editing environment

TypeScript syntax parsing of changed TS/TSX files and standalone validation-helper tests were run. Full `npm ci`, Prisma type generation, build, browser/API integration tests and restored-database execution were not performed: project dependencies and a running PostgreSQL instance were not available in this environment. No feature is represented as runtime-verified. Review changes with the team lead before merging or deploying.
