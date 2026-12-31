# MXLinkin Data Architecture & ERD Guide

## Executive Overview

MXLinkin is designed as a unified, multi-domain professional platform data model built around a high-fanout `User` core. The schema supports:

- Professional identity and profile depth
- Social graph and content engagement
- Messaging and communication workflows
- Jobs, recruiting, and enterprise sales workflows
- Learning and assessment flows
- Billing, premium entitlements, and monetization
- Moderation, governance, and trust controls
- Analytics, trend intelligence, and reporting

The relational design emphasizes **operational breadth** (social + jobs + sales + learning + creator + admin) while preserving entity boundaries that make feature packaging, API growth, and role-based access manageable.

## Domain-Centric ERD Decomposition

### 1) Identity, Account, and Access Domain

Primary entities:

- `User`
- `Profile`
- `Account` (Auth provider linkage)
- `Session`
- `VerificationToken`
- `ApiKey`
- `OAuthConnection`
- `BlockedUser`

Business value:

- Supports first-party and federated identity
- Enables account lifecycle controls (`ACTIVE`, `SUSPENDED`, `BANNED`)
- Separates authentication, session persistence, and API-level access channels

Core relationships:

- `User` 1:1 `Profile`
- `User` 1:N `Account`
- `User` 1:N `Session`
- `User` 1:N `ApiKey`

### 2) Social Graph and Professional Network Domain

Primary entities:

- `Connection`
- `Follow`
- `Mention`
- `ProfileView`
- `Recommendation`

Business value:

- Enables directed and mutual relationship models
- Supports recommendation and visibility workflows
- Provides network analytics and relevance scoring inputs

Core relationships:

- `Connection` models user-to-user states (`PENDING`, `ACCEPTED`, etc.)
- `Follow` models directional social graph
- `Recommendation` links giver/receiver identity context

### 3) Content, Engagement, and Feed Domain

Primary entities:

- `Post`
- `Comment`
- `Reaction`
- `CommentReaction`
- `Share`
- `Hashtag`
- `PostTag`
- `SavedPost`
- `Collection`, `CollectionPost`, `CollectionFollower`
- `Poll`, `PollOption`, `PollVote`
- `Media`, `Upload`, `Video`, `VideoView`

Business value:

- Full content lifecycle from authoring to distribution and engagement
- Saved/collection workflows for productivity and curation
- Rich interaction model for feed ranking and analytics

### 4) Messaging and Communication Domain

Primary entities:

- `Conversation`
- `ConversationParticipant`
- `Message`
- `MessageReadStatus`
- `MessageReaction`
- `MessageAttachment`
- `InMailCredits`
- `InMailLog`
- `MessageTemplate`
- `VideoCall`, `VideoCallParticipant`

Business value:

- Supports both standard messaging and premium direct outreach (InMail)
- Captures delivery/read states and conversation participation
- Provides monetizable communication constraints via credit models

### 5) Jobs, Recruiting, and Hiring Domain

Primary entities:

- `Job`
- `JobApplication`
- `Interview`
- `AssessmentTest`
- `TestAttempt`
- `SavedJob`
- `JobAlert`
- `SavedCandidate`
- `RecruiterPreferences`

Business value:

- Supports end-to-end hiring workflows for candidate and recruiter personas
- Provides stateful pipeline tracking (`APPLIED`, `REVIEWED`, etc.)
- Enables alerts, saved searches, and hiring analytics

### 6) Company and Employer Brand Domain

Primary entities:

- `Company`
- `CompanyAdmin`
- `CompanyFollower`
- `CompanyJob`, `CompanyJobApplication`
- `CompanyPost`, `CompanyPostReaction`, `CompanyPostComment`
- `CompanyReview`
- `CompanyCulture`, `CompanyCultureTestimonial`
- `EmployeeHighlight`

Business value:

- Supports branded employer presence and recruiting operations
- Provides company audience growth and conversion surfaces

### 7) Sales and CRM Domain

Primary entities:

- `Lead`
- `LeadActivity`
- `LeadList`, `LeadListItem`
- `SalesTeam`, `TeamMember`, `SharedLead`
- `SalesSearch`, `SalesNote`, `SalesTag`, `SalesLeadTag`
- `CrmIntegration`, `CrmSyncLog`
- `AccountMap`

Business value:

- Enables B2B sales workflows with team collaboration
- Supports CRM synchronization and activity traceability
- Drives premium tier value (`SALES_NAVIGATOR`)

### 8) Learning and Skills Domain

Primary entities:

- `Course`, `Lesson`
- `CourseEnrollment`, `LessonProgress`
- `Certificate`
- `LearningPath`, `LearningPathCourse`, `LearningPathEnrollment`
- `CourseDiscussion`, `DiscussionReply`, `DiscussionVote`
- `AssignmentSubmission`, `PeerReviewSubmission`
- `CourseResource`, `CourseRating`, `CourseNote`
- `Skill`, `SkillEndorsement`, profile skill-linked entities

Business value:

- Supports upskilling, credentialing, and learning retention
- Aligns educational outcomes with profile and employability signals

### 9) Monetization and Subscription Domain

Primary entities:

- `Subscription`
- `Payment`
- `User.premiumTier`

Business value:

- Supports plan lifecycle and payment tracking
- Enables entitlement-driven feature exposure
- Integrates with webhook-driven billing synchronization

### 10) Governance, Trust, and Compliance Domain

Primary entities:

- `Report`
- `ModerationLog`
- `IpBan`
- `Appeal`
- Notification/security and audit-adjacent models

SQL migration-backed compliance tables (accessed by raw SQL in services):

- `AuditLog`
- `DataRetentionPolicy`
- `DeletionRequest`
- `ModerationQueue`
- `NotificationDelivery`
- `AnalyticsEvent`

Business value:

- Delivers enterprise trust and incident handling capability
- Supports auditability and deletion/export policy workflows

## Key Relationship Flows (Business-Critical)

## Profile and Professional Identity

`User -> Profile -> (Experience/Education/Skill/Certifications/Projects/Honors/Publications/Patents/Volunteer/Languages)`

Enables rich candidate and professional representation.

## Content-to-Engagement Loop

`User -> Post -> (Comment/Reaction/Share/Media/Hashtag/PostTag/SavedPost/CollectionPost/PollVote)`

Enables discovery, retention, and ranking inputs.

## Recruiting Pipeline

`User(Recruiter) -> Job -> JobApplication -> Interview/TestAttempt`

Captures candidate lifecycle and recruiter operations.

## Communication and Conversion

`Conversation -> Message -> ReadStatus/Reaction/Attachment`  
`User -> InMailCredits -> InMailLog`

Supports professional outreach and monetized contact workflows.

## Sales Operations

`Lead -> LeadActivity`  
`LeadList <-> LeadListItem`  
`SalesTeam <-> TeamMember <-> SharedLead`  
`CrmIntegration -> CrmSyncLog`

Supports pipeline orchestration and CRM interoperability.

## Billing and Entitlements

`User -> Subscription -> Payment`  
`User.premiumTier -> feature access`

Supports commercial packaging and plan-level feature governance.

## Enum and Status Architecture

High-impact enums and roles:

| Category | Key Enums |
|---|---|
| Access & Account | `UserStatus`, `PremiumTier`, `SubscriptionStatus` |
| Social & Messaging | `ConnectionStatus`, `MessageStatus`, `NotificationType`, `Visibility` |
| Jobs & Hiring | `ApplicationStatus`, `JobStatus`, `EmploymentType`, `JobType` |
| Governance | `ReportStatus`, `ReportReason`, `ModerationAction`, `AppealStatus` |
| Analytics/Trend | `TrendStrength`, `InfluencerTier`, `SentimentType`, `AlertSeverity` |
| Billing | `PaymentStatus`, `PaymentMethod` |
| Learning/Survey | `EnrollmentStatus`, `CourseLevel`, `SurveyStatus`, `SurveyQuestionType` |

## Multi-Interface Data Support

The same model set supports:

- End-user web interactions
- Admin moderation and operations
- API-driven workflows and automation
- PWA/mobile-style usage via shared APIs

This reuse improves consistency and lowers duplication risk across interfaces.

## Data Architecture Strengths

- **Single-source user identity** with modular domain expansion
- **Strong relational breadth** for cross-module product scenarios
- **Lifecycle-aware statuses** across hiring, billing, moderation, and surveys
- **High integration readiness** through CRM and webhook tracking models
- **Analytics-grade entity granularity** for engagement and trend intelligence

## Scaling and Governance Notes

- Indexed lookup and unique constraints are present in key relation tables (e.g., social joins, subscription/user uniqueness, many child relations).
- Compliance-sensitive datasets are partially SQL-migration-managed; this allows flexibility but benefits from schema synchronization governance in future revisions.
- Tier and role fields are model-level primitives, enabling operator-configurable entitlement enforcement at API/UI layers.

## ERD-Oriented Commercial Conclusion

The MXLinkin schema is not a narrow social clone model; it is a **commercially extensible professional platform data backbone** covering social networking, hiring, learning, sales, messaging, monetization, and governance in one coherent relational system. This architecture is well-positioned for enterprise packaging, product line expansion, and integration-heavy deployment scenarios.

