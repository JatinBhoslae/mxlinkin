# MXLinkin Schema Interpretation Guide

## Schema Architecture Overview

MXLinkin uses a large Prisma schema centered on a relational PostgreSQL model with extensive domain segmentation. The schema supports high-feature density across:

- Identity and access
- Social content and engagement
- Messaging and communication
- Recruiting and enterprise workflows
- Sales/CRM operations
- Learning and credentialing
- Billing and premium entitlements
- Governance, moderation, and compliance

The schema design prioritizes feature interoperability through shared identity primitives while maintaining module-level entity boundaries.

## Domain Grouping Map

| Domain | Core Models |
|---|---|
| Identity & Access | `User`, `Profile`, `Account`, `Session`, `VerificationToken`, `ApiKey`, `OAuthConnection`, `BlockedUser` |
| Social & Content | `Post`, `Comment`, `Reaction`, `Share`, `Hashtag`, `PostTag`, `SavedPost`, `Poll*`, `Collection*`, `Media`, `Upload`, `Video*` |
| Network Graph | `Connection`, `Follow`, `Recommendation`, `ProfileView`, `Mention` |
| Messaging | `Conversation*`, `Message*`, `InMailCredits`, `InMailLog`, `MessageTemplate`, `VideoCall*` |
| Jobs & Recruiting | `Job`, `JobApplication`, `Interview`, `AssessmentTest`, `TestAttempt`, `SavedJob`, `SavedCandidate`, `JobAlert` |
| Company | `Company*`, `CompanyJob*`, `CompanyPost*`, `CompanyReview`, `CompanyCulture*`, `EmployeeHighlight` |
| Sales/CRM | `Lead*`, `SalesTeam*`, `SalesSearch`, `SalesNote`, `SalesTag*`, `CrmIntegration`, `CrmSyncLog` |
| Learning | `Course*`, `Lesson*`, `Certificate`, `LearningPath*`, `CourseDiscussion*`, `AssignmentSubmission`, `PeerReviewSubmission` |
| Billing | `Subscription`, `Payment`, `User.premiumTier` |
| Governance | `Report`, `ModerationLog`, `IpBan`, `Appeal` |
| Survey & Research | `Survey*`, `SurveyAnalytics`, `SurveyShare` |
| Analytics & Trend | `PostAnalytics`, `JobAnalytics`, `Trending*`, `InfluencerActivity`, `TrendingAlert` |

## Key Fields That Enable Product Behavior

### Identity and Commercial Control

- `User.status`: account enforcement and moderation outcomes
- `User.premiumTier`: feature package access
- `User.isAdmin`: privileged operations control
- `Subscription.status` + period windows: billing lifecycle state

### Workflow and State Transition Fields

- `JobApplication.status`
- `Report.status`
- `Appeal.status`
- `Message.status`
- `Survey.status`, `SurveyResponse.status`
- `ScheduledPost.status` and publish scheduling fields

### Trust and Audit-Relevant Fields

- `ModerationLog.*` action context
- `IpBan.reason/expiresAt`
- `ApiKey.lastUsedAt/expiresAt/revokedAt`
- Data export/deletion support models and SQL migration-backed audit tables

## Key Enum Topology

| Enum Family | Representative Enums |
|---|---|
| Access & Tiering | `UserStatus`, `PremiumTier`, `SubscriptionStatus` |
| Content & Interaction | `Visibility`, `ReactionType`, `CommentReactionType` |
| Messaging | `MessageStatus`, `NotificationType` |
| Hiring | `ApplicationStatus`, `JobStatus`, `EmploymentType` |
| Moderation | `ReportReason`, `ReportStatus`, `ModerationAction`, `AppealStatus` |
| Billing | `PaymentStatus`, `PaymentMethod` |
| Analytics/Trends | `TrendStrength`, `InfluencerTier`, `AlertSeverity` |
| Learning/Survey | `EnrollmentStatus`, `SurveyStatus`, `SurveyQuestionType`, `SurveyResponseStatus` |

## Relationship Patterns

### Hub-and-Spoke Pattern

`User` is the relational hub for most modules. This enables:

- Unified entitlement checks
- Cross-domain analytics
- Consolidated export/deletion operations

### Join and Pivot Structures

High-use join models include:

- `Connection`, `Follow`
- `ConversationParticipant`
- `LeadListItem`, `TeamMember`, `SharedLead`
- `CollectionPost`, `CollectionFollower`
- `LearningPathCourse`, `LearningPathEnrollment`
- `SalesLeadTag`

These models provide flexible relationship cardinality and status metadata.

### Hierarchical Content Structures

- Comment threads via self-relation (`parentComment`/`replies`)
- Discussion replies and vote models
- Survey question-option-answer hierarchy

## Schema Design Decisions and Technical Implications

### Decision: User-Centric Domain Unification

Implication:

- Faster cross-module feature construction
- Easier account-level governance
- Higher discipline required around query optimization

### Decision: Enum-Driven State Machines

Implication:

- Predictable lifecycle transitions
- API/UI can enforce state-specific constraints cleanly

### Decision: Dedicated Monetization Models

Implication:

- Subscription and payment lifecycle is explicit and auditable
- Tier gating can remain stable even as feature count grows

### Decision: SQL-Backed Compliance Complements

Implication:

- Greater flexibility for operational tables
- Requires schema governance to avoid Prisma/SQL drift

## Billing and Entitlement Schema Notes

Primary billing architecture:

- `Subscription` as account-plan anchor
- `Payment` as transactional ledger
- `User.premiumTier` as real-time entitlement lookup
- `InMailCredits` for premium communication metering

This combination supports:

- plan upgrades/downgrades
- payment state reconciliation
- feature gating enforcement

## Notification and Workflow Schema Notes

Core notification persistence is modeled directly (`Notification`, `NotificationPreference`, `PushSubscription`), while delivery and advanced compliance-event processing also leverage migration-backed SQL tables in some flows.

Operationally this supports:

- in-app stateful notifications
- channel preference management
- extensible delivery pipelines

## Search and Analytics Schema Notes

Analytics and trend models are explicit:

- `PostAnalytics`, `JobAnalytics`, `ProfileView`
- `TrendingMetric`, `TrendingTopic`, `HashtagMetric`, `InfluencerActivity`
- `TrendingPrediction`, `TrendingAlert`
- `SurveyAnalytics`

These models enable:

- executive dashboards
- trend forecasting
- module-level performance insights

## Lifecycle-Sensitive Model Families

| Lifecycle | Models |
|---|---|
| Account | `User`, `Session`, `Account`, `ApiKey`, `BlockedUser` |
| Recruiting | `Job`, `JobApplication`, `Interview`, `AssessmentTest`, `TestAttempt` |
| Moderation | `Report`, `ModerationLog`, `Appeal`, `IpBan` |
| Billing | `Subscription`, `Payment` |
| Outreach | `InMailCredits`, `InMailLog`, `Message*` |
| Survey | `Survey*`, `SurveyAnalytics` |
| Scheduled Ops | `ScheduledPost`, notification/compliance processing models |

## Schema-to-Architecture Readiness View

The schema demonstrates strong enterprise readiness:

- broad domain coverage
- clear lifecycle states
- explicit monetization and governance primitives
- robust entity decomposition for modular API architecture

MXLinkin’s schema is suitable for large feature surfaces, team-level product ownership, and commercialization at tiered enterprise depth.

