# MXLinkin QA round 3

Baseline: the previous `MXLinkin_QA_Updated_Source.zip` with the complete `MXLinkin_QA_Followup.patch` applied. The current GitHub HEAD could not be retrieved in the execution environment. Apply only if `git apply --check` succeeds. No application secrets, database dumps, or personal PDF reference data are included.

## Changes
- Onboarding interest options appear only after a search, with selected topics visible independently. Existing location, company and education datalists require a typed query.
- The personal post composer places collaborators and saved Draft controls near its audience selector. Drafts now restore selected eligible collaborators as well as media and text. No invitations are sent until publication. New invitations generate notifications transactionally with the post. Recipients accept or decline from Notifications; accepted public personal posts appear in the collaborator's profile Activity and full activity page. Older invitations remain accessible at `/feed/collaborations` and are not backfilled into notifications.
- Profile and account settings have separate country calling-code and national-number controls. Backend checks the supported national number lengths and URL syntax. The supported country list is limited and does not verify phone ownership or website reachability; a valid `.co` domain is not inherently an error. Legacy invalid contact information may need correction.
- Resources supports Send profile in a message (recipient selection, then review/send), Save to PDF (authenticated PDFKit download of the current member's data), Saved items, Activity, About this member and Copy profile link. Clipboard failure offers a selectable fallback. The PDF design is based on the supplied two-column reference, not a pixel-exact reproduction. No private reference content is hardcoded.
- Profile connection count links to `/network/connections`, which already supports search, filters, Message, and Remove connection. The connection action list can overflow rather than clip its last menu.
- `/jobs/post` is the existing general job posting workflow. Added links on `/jobs` and clearer company directory navigation through For Business. Existing company creation lives at `/companies/create`, and the directory at `/companies`. Company-specific `CompanyJob` posting/application is a separate data model and was not changed; the existing general job form does not automatically publish a vacancy under that separate company Jobs tab.
- `/network/newsletters` now has a dedicated newsletter creation dialog (title, frequency, description, optional device image), real DB metadata and subscription records for newly created newsletters, and a non-clipped subscription dropdown. The new tables are additive, and legacy subscriptions remain supported. This does not implement newsletter edition publishing, automatic network invitations, subscriber email/push delivery or migration of legacy article-based newsletters.

## Installation (local database only)
1. Stop the app. Verify `git status` is clean. Extract the round-three ZIP into Downloads.
2. `git apply --check ~/Downloads/MXLinkin_QA_Round3.patch`
3. If no errors, `git apply ~/Downloads/MXLinkin_QA_Round3.patch`.
4. Back up the local DB with `pg_dump -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -Fc -f "$HOME/mxlinkin-before-qa-round3.dump"`.
5. Apply the new migration **once**, assuming the prior round's two migrations succeeded:
   `psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261231160000_qa_newsletter/migration.sql`
6. Grant runtime table access:
   `psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 -c 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "QaNewsletter", "QaNewsletterSubscription" TO mxlinkin;'`
7. Use Node 24: `export PATH="$(brew --prefix node@24)/bin:$PATH"`; `npx prisma generate`; `node scripts/qa-followup-validation.cjs`; `npm run dev`.
8. Run `npx tsc --noEmit` and `npm run build` separately before pushing. Compare any pre-existing build errors with the baseline. No migration reset or prior migration rerun is needed. Do not use the direct SQL instructions on production; coordinate the migration history with the team.

## Verification
30 standalone validation assertions passed. 30 changed/new TypeScript/TSX files parsed without syntax errors. The full Next.js build, Prisma generation/DB migration, actual PDF generation, and browser integration tests were not run here (dependencies and the user's running PostgreSQL are unavailable). This is a proposed patch, not a verified release.

## Remaining checks (unchecked in prior checklist or affected by round 3)
- Onboarding topics: no unselected options on empty search; type a topic, select it, and remove it.
- Phone number: country code +91, reject 9 national digits; accept 10 digits; reject letters. Website: reject arbitrary text and missing scheme; accept a correctly formatted HTTP(S) URL. Valid founding year still needs a retest.
- Resources: six actions, menu clipping, actual profile URL on clipboard, actual PDF file (not print), choose recipient and send profile.
- Connections: click count, list all, search, message and remove a test connection; count updates.
- Composer: collaborator controls, save draft with text/media/collaborators, reopen after refresh, publish; notification arrives for recipient, accept/decline, attribution and both activity views. Withdraw/revoke removes accepted attribution.
- Article Save Draft (previously unchecked). Check the draft is visible in My Articles and not public.
- Newsletter creation/upload, subscription persistence, last three-dot dropdown; separately confirm existing newsletter subscription sharing still works.
- Company logo/banner upload, persistence, dummy posts/jobs absent, real employee cards, employee Connect/Message and persistence. Empty jobs tab was observed working; positive case not verified.
- Jobs posting and company directory/creation navigation. General job posting should create a real job; company-specific posting is not implemented in this patch.
- Password change (previously unchecked).
- Prior known limitations: privacy coverage across all access paths, external Agora/Stripe/Twilio, and collaboration scheduling/shared editing. No credentials were added.
