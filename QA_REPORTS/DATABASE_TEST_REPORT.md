# PostgreSQL and Prisma test report

The configured endpoint is loopback. It was queried in a transaction with `transaction_read_only=on`. Catalog counts were 177 tables, 665 indexes and 240 foreign keys. No user records were extracted.

Catalog-only tables: AccountPreferences, _HashtagToPost, _prisma_migrations. Missing Prisma model tables: none. This comparison does not prove field, index or constraint parity.

## Migration inventory

- `prisma/migrations/20261210160000_browser_broadcast_metadata/migration.sql` — finished in catalog
- `prisma/migrations/20261210180000_browser_broadcast_schedule/migration.sql` — finished in catalog
- `prisma/migrations/20261211103000_resume_builder_drafts/migration.sql` — finished in catalog
- `prisma/migrations/20261211115500_resume_original_files/migration.sql` — finished in catalog
- `prisma/migrations/20260125135111_add_soft_delete_to_groups/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125152449_add_profile_enhancements/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125152739_add_follow_and_connection_note/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125152938_enhance_jobs_with_applications/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125153251_add_application_notification_types/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125154543_fix_course_enums_and_notifications/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125155355_add_message_read_status_and_attachments/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125155924_add_analytics_models/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125160235_add_moderation_system/migration.sql` — no matching applied record observed
- `prisma/migrations/20260125161231_add_certificates_and_sales_navigator/migration.sql` — no matching applied record observed
- `prisma/migrations/20260126000000_add_recruiter_models/migration.sql` — no matching applied record observed
- `prisma/migrations/20260126120000_add_inmail_tracking/migration.sql` — no matching applied record observed
- `prisma/migrations/20260126130000_add_lead_scoring/migration.sql` — no matching applied record observed
- `prisma/migrations/20260126153006_add_team_collaboration_and_crm_integration/migration.sql` — no matching applied record observed
- `prisma/migrations/20260126180504_add_final_features/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127011833_add_premium_and_pwa_features/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127012057_add_workshops/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127012224_add_video_calls/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127060710_add_missing_models/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127060929_add_event_attendee_user_relation/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127061049_add_event_organizer_relation/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127062121_add_trending_topic/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127062316_add_gif_user_post_relations/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127062701_add_group_announcements_and_rules/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127062754_update_group_announcements/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127062839_update_group_rules/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127115901_add_profile_languages/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127121130_add_profile_sections/migration.sql` — no matching applied record observed
- `prisma/migrations/20260127124228_add_all_remaining_features/migration.sql` — no matching applied record observed
- `prisma/migrations/20260128035814_add_culture_peer_review/migration.sql` — no matching applied record observed
- `prisma/migrations/20260128132711_add_trending_analytics_system/migration.sql` — no matching applied record observed
- `prisma/migrations/20260128133000_add_payment_ipban_appeal_models/migration.sql` — no matching applied record observed
- `prisma/migrations/20260228101652_messaging_reactions_and_conversation_state/migration.sql` — no matching applied record observed
- `prisma/migrations/20260306120000_add_comment_actions/migration.sql` — no matching applied record observed
- `prisma/migrations/20260309120000_add_profile_contact_and_identity_fields/migration.sql` — no matching applied record observed
- `prisma/migrations/20261201_privacy_settings/migration.sql` — no matching applied record observed
- `prisma/migrations/20261202_account_preferences/migration.sql` — no matching applied record observed
- `prisma/migrations/20261204_push_types/migration.sql` — no matching applied record observed

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| DB-01 | Database | Prisma schema validation | prisma validate accepts the checked-in schema | Valid Prisma schema | PASS | ? | prisma/schema.prisma |
| DB-02 | Database | Configured PostgreSQL catalog connectivity | Read-only catalog transaction executes | Catalog query returned read_only=on | PASS | ? | evidence/database.json |
| DB-03 | Database | Migration replay | Fresh install reproduces the complete schema | Historical migrations contain DROP COLUMN operations. Replay not performed. | BLOCKED | ? | prisma/migrations |
| DB-05 | Database | Complete constraints, orphan detection, query plans and pool sizing | Verify all application invariants and representative workloads | Catalog inventory only. Synthetic test coverage is listed separately. | NOT TESTED | ? |  |
| DB-06 | Database | Generated Prisma client matches schema models | All 174 schema models are present in the installed client | Installed Prisma 6.0.0 client exposes 173 models and omits ResumeDraft | FAIL | Medium | evidence/toolchain-summary.json |
| DB-IS-01 | Database | User email uniqueness | Duplicate email rejected with Prisma P2002 | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| DB-IS-02 | Database | Account owner foreign key | Account with missing owner rejected with Prisma P2003 | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| DB-IS-03 | Database | Transaction rollback | Throwing after an insert leaves no inserted user | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| DB-IS-04 | Database | Account cascade | Deleting a synthetic user removes that user’s linked OAuth account | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| MODEL-1 | Database | User | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-2 | Database | Profile | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-3 | Database | Experience | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-4 | Database | Education | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-5 | Database | Skill | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-6 | Database | SkillEndorsement | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-7 | Database | ProfileCertification | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-8 | Database | ProfilePublication | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-9 | Database | ProfilePatent | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-10 | Database | ProfileProject | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-11 | Database | ProfileVolunteer | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-12 | Database | ProfileHonor | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-13 | Database | Recommendation | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-14 | Database | Post | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-15 | Database | Comment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-16 | Database | CommentReaction | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-17 | Database | CommentShare | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-18 | Database | Reaction | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-19 | Database | Connection | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-20 | Database | Follow | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-21 | Database | Conversation | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-22 | Database | ConversationParticipant | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-23 | Database | Message | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-24 | Database | MessageReadStatus | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-25 | Database | MessageReaction | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-26 | Database | MessageAttachment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-27 | Database | VideoCall | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-28 | Database | VideoCallParticipant | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-29 | Database | Notification | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-30 | Database | Group | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-31 | Database | GroupMember | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-32 | Database | Job | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-33 | Database | JobApplication | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-34 | Database | SavedJob | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-35 | Database | JobAlert | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-36 | Database | SavedCandidate | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-37 | Database | RecruiterPreferences | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-38 | Database | Media | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-39 | Database | Hashtag | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-40 | Database | Share | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-41 | Database | Course | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-42 | Database | Lesson | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-43 | Database | CourseEnrollment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-44 | Database | LessonProgress | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-45 | Database | Certificate | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-46 | Database | LiveWorkshop | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-47 | Database | WorkshopAttendee | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-48 | Database | Lead | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-49 | Database | LeadList | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-50 | Database | LeadListItem | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-51 | Database | LeadActivity | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-52 | Database | AccountMap | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-53 | Database | ProfileView | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-54 | Database | PostAnalytics | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-55 | Database | JobAnalytics | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-56 | Database | Report | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-57 | Database | ModerationLog | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-58 | Database | Account | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-59 | Database | Session | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-60 | Database | VerificationToken | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-61 | Database | Company | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-62 | Database | CompanyFollower | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-63 | Database | CompanyAdmin | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-64 | Database | CompanyJob | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-65 | Database | CompanyJobApplication | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-66 | Database | CompanyPost | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-67 | Database | CompanyPostReaction | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-68 | Database | CompanyPostComment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-69 | Database | Upload | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-70 | Database | Subscription | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-71 | Database | NotificationPreference | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-72 | Database | PushSubscription | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-73 | Database | SalesTeam | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-74 | Database | TeamMember | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-75 | Database | SharedLead | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-76 | Database | CrmIntegration | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-77 | Database | CrmSyncLog | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-78 | Database | Event | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-79 | Database | EventAttendee | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-80 | Database | Article | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-81 | Database | ArticleReaction | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-82 | Database | ArticleComment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-83 | Database | Video | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-84 | Database | VideoView | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-85 | Database | Quiz | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-86 | Database | QuizAttempt | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-87 | Database | CalendarSync | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-88 | Database | LiveStream | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-89 | Database | BrowserBroadcast | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-90 | Database | ResumeDraft | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-91 | Database | Recording | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-92 | Database | StreamAnalytics | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-93 | Database | ViewerSession | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-94 | Database | OAuthConnection | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-95 | Database | ConnectionNote | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-96 | Database | BlockedUser | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-97 | Database | GifAttachment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-98 | Database | ScheduledPost | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-99 | Database | ProfileLanguage | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-100 | Database | ProfileSettings | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-101 | Database | InMailCredits | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-102 | Database | InMailLog | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-103 | Database | MessageTemplate | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-104 | Database | Interview | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-105 | Database | AssessmentTest | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-106 | Database | TestAttempt | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-107 | Database | EmployeeHighlight | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-108 | Database | CompanyReview | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-109 | Database | ApiKey | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-110 | Database | SavedPost | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-111 | Database | SavedItemsCollection | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-112 | Database | Collection | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-113 | Database | CollectionPost | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-114 | Database | CollectionFollower | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-115 | Database | HashtagFollow | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-116 | Database | Poll | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-117 | Database | PollOption | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-118 | Database | PollVote | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-119 | Database | TrendingMetric | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-120 | Database | TrendingTopic | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-121 | Database | HashtagMetric | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-122 | Database | InfluencerActivity | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-123 | Database | TrendingPrediction | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-124 | Database | TrendingAlert | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-125 | Database | GroupAnnouncement | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-126 | Database | GroupRule | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-127 | Database | LearningPath | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-128 | Database | LearningPathCourse | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-129 | Database | LearningPathEnrollment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-130 | Database | SalaryInsight | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-131 | Database | SponsoredJob | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-132 | Database | SponsoredPost | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-133 | Database | LeadGenForm | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-134 | Database | LeadGenSubmission | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-135 | Database | ConversionEvent | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-136 | Database | CourseDiscussion | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-137 | Database | DiscussionReply | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-138 | Database | DiscussionVote | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-139 | Database | PeerReview | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-140 | Database | FeaturedArticle | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-141 | Database | AiRecommendation | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-142 | Database | Translation | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-143 | Database | CompanyCulture | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-144 | Database | CompanyCultureTestimonial | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-145 | Database | AssignmentSubmission | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-146 | Database | PeerReviewSubmission | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-147 | Database | SmartReplyTemplate | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-148 | Database | CourseNote | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-149 | Database | CourseResource | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-150 | Database | CourseRating | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-151 | Database | Badge | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-152 | Database | UserBadge | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-153 | Database | Payment | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-154 | Database | IpBan | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-155 | Database | Appeal | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-156 | Database | Mention | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-157 | Database | PostTag | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-158 | Database | Survey | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-159 | Database | SurveyQuestion | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-160 | Database | SurveyQuestionOption | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-161 | Database | SurveyResponse | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-162 | Database | SurveyAnswer | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-163 | Database | SurveyAnalytics | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-164 | Database | SurveyShare | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-165 | Database | MarketplaceProduct | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-166 | Database | MarketplaceOrder | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-167 | Database | StudyGroup | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-168 | Database | ReferralRequest | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-169 | Database | SalesSearch | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-170 | Database | SalesNote | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-171 | Database | SalesTag | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-172 | Database | SalesLeadTag | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-173 | Database | PricingPlan | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
| MODEL-174 | Database | PrivacySettings | Physical table present in configured schema | Table present | PASS | — | evidence/database.json |
## December 13 current checkout audit

The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| CUR-DB-01 | Database | Prisma schema validation | Valid schema | Valid | PASS |  | prisma validate |
| CUR-DB-02 | Database | Configured database migration status | No pending migrations | 42 migrations found and schema up to date | PASS |  | prisma migrate status |
| CUR-DB-03 | Database | QA fixture target | Separate empty database initialized | Verified isolated target, then created schema with Prisma | PASS |  | Prisma db push --skip-generate |
| CUR-DB-04 | Database | Known fixture residue | No known job-suite fixtures in configured database | 132 users, 96 posts, 0 matching fixture users, 0 matching fixture jobs | PASS |  | Read-only Prisma counts |
| DB-IS-01 | Database | User email uniqueness | Duplicate email rejected with Prisma P2002 | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| DB-IS-02 | Database | Account owner foreign key | Account with missing owner rejected with Prisma P2003 | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| DB-IS-03 | Database | Transaction rollback | Throwing after an insert leaves no inserted user | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| DB-IS-04 | Database | Account cascade | Deleting a synthetic user removes that user’s linked OAuth account | Verified on isolated PostgreSQL with synthetic records | PASS | — | test-isolated-db.cjs |
| CUR-DB-06 | Database | Catalog and relation validation | Existing generated models have backing tables and validated foreign keys | 177 tables, 665 indexes, 240 validated foreign keys, zero missing generated-model tables | PASS |  | evidence/catalog-current.json |
| CUR-DB-07 | Database | Generated Prisma client matches schema | All 174 declared models have delegates | Generated client has 173 models and lacks ResumeDraft | FAIL | Medium | prisma/schema.prisma:1687 and generated Prisma DMMF |
| CUR-DB-08 | Database | Generated model columns and stored NULLs | Each generated scalar field has a backing column | 1,581 checked, none missing. No NULL rows in 25 nullable list columns audited | PASS |  | evidence/columns-current.json |

The first Jest launch loaded the app-configured database and ran synthetic fixture writes and cleanup before it was stopped. The read-only residue check covered known job-suite fixtures and headline row counts. It cannot establish that every table is unchanged. The repeat used a separate database. No reset, truncation, or destructive migration was issued.
