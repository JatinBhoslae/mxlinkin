# MXLinkin QA follow-up — development candidate

## Baseline and application

This patch was prepared against `MXLinkin_QA_Updated_Source.zip` (the earlier QA patch applied to the company-provided source). The original archive and earlier patch were compared to locate previous edits and annotate the changed functions/features. The latest GitHub repository could not be fetched in the editing environment. Apply with Git's context check; do not blindly overwrite your latest branch or push company-owned code to an unauthorized repository. No environment file, credentials, database dump, screenshots, uploads or build outputs are included.

Stop Next.js (Ctrl+C). In your existing local repository, confirm your authorized working branch and commit or stash your own changes first. Extract the downloaded follow-up ZIP to Downloads, then:

```sh
cd ~/Downloads/mxlinkin-web-dev
git status
git switch -c fix/qa-followup
git apply --check ~/Downloads/MXLinkin_QA_Followup.patch
git apply ~/Downloads/MXLinkin_QA_Followup.patch
git diff --stat
```

If `git apply --check` fails, stop. Do not run the subsequent apply command or overwrite the files. Review conflicts against your latest local commit. The ZIP contains the patch at its root. Use a different branch name if that branch already exists.

## Local database migration

The earlier QA preference/draft migration must already be present in your database. These two new migrations add draft media/schedule fields and a consent-based post collaboration table. They do not delete existing data. Use the authorized local PostgreSQL administrator and back up the existing database first:

```sh
export PATH="$(brew --prefix postgresql@18)/bin:$PATH"
pg_isready -h 127.0.0.1 -p 55432
pg_dump -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -Fc -f "$HOME/mxlinkin-before-qa-followup.dump"
psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261231140000_qa_draft_media/migration.sql
psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 --single-transaction -f prisma/migrations/20261231141000_qa_post_collaboration/migration.sql
psql -h 127.0.0.1 -p 55432 -U postgres -d mxlinkin -v ON_ERROR_STOP=1 -c 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "PersonalPostDraft", "PostCollaboration" TO mxlinkin;'
export PATH="$(brew --prefix node@24)/bin:$PATH"
npx prisma generate
node scripts/qa-followup-validation.cjs
npm run dev
```

Stop if a command fails. Do not use `prisma migrate reset`, `db push`, or seed against the restored company database. If your earlier draft table is missing, review/apply the prior `20261231090000_mxlinkin_qa_preferences` migration first, following the original patch README. For a production/shared environment, use the team's approved migration workflow rather than manual SQL.

## Follow-up changes and regression checks

| Area | Changes | Local acceptance check |
| --- | --- | --- |
| Onboarding experience | Edit/remove existing entries and company catalogue plus actual company directory autocomplete | Add a role, edit it, save, navigate Back/Continue and finish onboarding. Type Microsoft and a real company in the directory. |
| Onboarding education | School, degree, field and graduation year suggestions; edit/remove before completion | Add, edit and save education and verify persisted profile. Test year boundaries. Schools/degrees may still be entered manually. |
| Onboarding skills/topics | Search the shared skill catalogue, show selections, expand topic catalogue and validate recognized topics server-side | Search Python, HTML and cybersecurity; select/deselect and verify saved entries. Catalogues are finite, not a global taxonomy. |
| Profile validation | Only relevant phone, birthday and website errors; inline error and focus/scroll to invalid field; clearing birthday works | Test each invalid field separately, then valid values and optional blanks. Check old invalid records can be corrected. |
| Resources | Remove clipping on the profile card; preserve existing menu | Open Resources at desktop and 1024px; test links and print. Existing basic menu does not yet implement every LinkedIn resource action. |
| Activity and feed composer | Same CreatePostModal from profile Activity and Feed, including media | Compare composers, create a post, confirm Activity refreshes. |
| Personal draft | Save/discard/keep-editing prompt on dismissal, visible feed draft entry, resume/delete, restore owned attachments and schedule | Save text plus photo, reopen from feed, verify restored photo, edit and publish; check the draft is deleted. Verify second account cannot see the draft. One server draft per account; collaborator selections are not retained in drafts. Browser navigation/tab close is not intercepted. |
| Article | Separate title/content/email messages, pending valid tags/emails included on submit, catalogue tag suggestions, consent-aware email suggestions | Try all three actions with distinct articles. Verify draft/review state and published feed visibility. Email suggestions only show explicitly shared contact emails for accepted connections. User must clear incomplete email input. The unused summary field was removed because the existing API did not persist it. Exact previous 400/validation cause remains unconfirmed. |
| Settings | Green save confirmation; honest permanent note about partial enforcement | Change preferences, refresh, and verify persistence. Use two test accounts for direct profile, activity and messaging restriction checks. |
| Privacy | Main profile API, activity, global/people search, direct conversation creation/message sending, and three known profile-view recording routes honor relevant preferences | Test public/connections/private and field visibility, and non-connection messaging. Alternate APIs, media access, sockets, active status, indexing and all search/feed pathways still need a complete audit. Not a production privacy guarantee. |
| Collaborative posts | First implementation: invite up to five accepted connections on an online public personal post; receive/accept/decline/withdraw/revoke invitations in `/feed/collaborations`; accepted coauthor names on main post cards | Use two connected accounts. Invite, publish, verify no attribution before acceptance; accept, refresh, verify attribution; withdraw and verify removal. No shared editing, scheduled/private/group/company post collaborations, push notifications or complete profile-activity parity. |
| Previous fixes | Earlier changes retained; comments added by comparing the supplied original archive with the patched files | Retest every bug in the sequential QA sheet, especially article workflows, settings, company posts/jobs/people, suggested connections and saved jobs. |

The earlier regression checklist records several passing checks. These were not rerun here. Treat the follow-up changes as pending local runtime verification. Agora, Stripe and Twilio remain untouched because credentials are not available.

## Verification and remaining limits

- TypeScript/TSX syntax parsing and 16 standalone helper/catalogue assertions passed in the editing environment. These do not establish a successful TypeScript typecheck or full application build.
- The Git patch was checked against the earlier supplied source snapshot. It is not verified against the latest GitHub commit.
- No dependency install, Prisma generation/validation, database migration execution, browser session, end-to-end test or production build was available here. Run local tests before reporting a bug as fixed. Full privacy enforcement and full LinkedIn collaboration/Resources parity remain incomplete.
- `QA` comments mark changed functions/features from both rounds. They are implementation explanations, not claims that those features are fully verified.
