# MXLinkin API Capability Collection

## API Overview

MXLinkin exposes a large App Router API surface (`app/api/**/route.ts`) with hundreds of route handlers organized by product domain. The API architecture supports:

- User and admin interfaces
- Tier-gated premium workflows
- CRM/webhook/OAuth integrations
- Scheduled automation and maintenance jobs
- Rich analytics, search, and export operations

## Authentication and Access Patterns

Primary patterns:

- Session + Bearer hybrid auth via `@/lib/api-auth`
- Route-level direct session checks (`session?.user?.id`)
- Admin checks via `admin-rbac` and admin helpers
- Premium checks via `requirePremium(feature)`
- Select secure wrapper (`withSecureRoute`) support for origin, rate limit, permission and ownership validation

## API Route Family Map

| Family | Scope |
|---|---|
| `auth`, `account`, `security`, `settings` | Authentication, account lifecycle, trust controls |
| `profile`, `users`, `network`, `follow` | Identity graph and profile management |
| `feed`, `posts`, `collections`, `hashtags`, `activity` | Content and engagement operations |
| `messaging`, `messages`, `conversations`, `notifications`, `inmail`, `calls` | Communication workflows |
| `jobs`, `recruiter`, `applications`, `companies` | Hiring and recruiting |
| `sales`, `crm`, `integrations`, `contacts/import` | Sales navigator and integrations |
| `learning`, `courses`, `skills`, `surveys` | Learning and assessment products |
| `premium`, `billing`, `payments` | Commercial and subscription operations |
| `analytics`, `trending`, `search` | Reporting, trend, and discovery |
| `gdpr`, `data/export`, `data/import` | Compliance and data lifecycle |
| `admin`, `enterprise` | Operator governance and control plane |
| `cron`, `webhooks` | Automation and event integration |

## Endpoint Grouping by Product Module

## Identity and Profile

- `GET/PUT /api/user/profile`
- `/api/profile/*` (profile data, sections, recommendations, skills, completeness)
- `/api/users/*` (user-centric operations, suggestions, blocks, stats)

## Social Graph and Feed

- `/api/feed/*` (posts, comments, reactions, reports, saved)
- `/api/posts/*`, `/api/saved-posts/*`
- `/api/follow/*`, `/api/network/*`, `/api/collections/*`, `/api/hashtags/*`

## Messaging and Communication

- `/api/messaging/*`, `/api/messages/*`, `/api/conversations/*`
- `/api/notifications/*`, `/api/inmail/*`
- `/api/calls/*`, `/api/video-calls/*`

## Jobs and Recruiting

- `/api/jobs/*`
- `/api/recruiter/*`
- `/api/applications/*`
- `/api/companies/*` plus company-specific jobs/applications

## Sales and CRM

- `/api/sales/*` (leads, lists, activities, team, searches, signals)
- `/api/crm/*`
- `/api/integrations/ats/*`, `/api/integrations/calendar/*`
- `/api/contacts/import/*` (CSV + provider-based imports)

## Learning and Skills

- `/api/learning/*`
- `/api/courses/*`
- `/api/skills/*`
- `/api/surveys/*`

## Billing and Monetization

- `/api/premium/*`
- `/api/billing/*`
- `/api/payments/*`
- Stripe webhook endpoints

## Administration and Governance

- `/api/admin/*` (users, reports, moderation, appeals, feature flags, subscriptions, IP bans, verification)
- `/api/enterprise/controls`

## API Conventions

Common conventions observed:

- JSON request/response payloads
- Authenticated routes return `401` on missing session
- Domain-specific `404/403/422` semantics by handler
- Structured route foldering with dynamic params (`[id]`, nested action routes)

## Request Validation and Guardrails

Validation approaches:

- Zod schemas in auth and selected routes/services
- Targeted sanitization and validation utilities in `lib/input-validation.ts`
- File/media validation in upload and storage routes

Guardrails:

- Rate limiting framework available (`lib/rate-limit.ts`)
- Security wrapper includes origin/rate/permission checks
- Cron routes protected by `CRON_SECRET` bearer pattern

## Role and Tier Constrained APIs

Examples:

- Admin-only role update: `/api/admin/users/[userId]/role`
- Premium-gated messaging/outreach logic via `requirePremium` and credit checks
- Advanced search and feature-flag-conditioned endpoints returning upgrade or feature-disabled responses

## Webhooks and Event APIs

Inbound:

- `/api/webhooks/stripe`
- `/api/webhooks/hubspot`
- `/api/webhooks/salesforce`

Outbound subscription model:

- `/api/webhooks/subscriptions`
- `/api/webhooks/subscriptions/[subscriptionId]/deliveries`

Commercial significance:

- Enables external orchestration and enterprise integration patterns

## File and Media API Coverage

- `/api/upload`
- `/api/upload/profile-image`
- `/api/storage/presign`
- `/api/videos/*`
- `/api/media/*`

Capabilities:

- signed upload workflows
- media serving and status handling
- content-type and safety controls

## Search, Filter, and Pagination Patterns

Patterns across families:

- Query params for `page`, `limit`, `offset`, filtering keys
- Saved search and search history surfaces in sales and global search modules
- Advanced filtering in jobs/sales/search APIs

## Operational and Admin API Surfaces

Notable operator APIs:

- Moderation actions and queue handling
- User status/role/ban controls
- Feature flag updates
- Appeal and report lifecycle management
- Subscription intervention APIs

## API Use by Persona

| Persona | Primary API Families |
|---|---|
| Professional user | profile, feed, network, messaging, jobs, notifications |
| Recruiter | jobs, recruiter, applications, interviews, companies |
| Sales user | sales, crm, leads, searches, team |
| Admin | admin, enterprise, moderation, reports, subscriptions |
| Integrator | webhooks, integrations, contacts import, oauth |

## API Extensibility Value

MXLinkin’s API topology is commercially valuable because it supports:

- multi-product packaging in one backend
- integration-driven deployments
- admin and operator orchestration at scale
- role/tier-aware customization pathways

## API Collection Readiness Summary

MXLinkin includes a broad, domain-structured API collection that can support:

- enterprise implementations
- partner integrations
- feature-tier monetization
- governance-heavy operations

Configuration required:

- production secrets and OAuth/webhook credentials
- environment-specific security and CORS settings
- infrastructure for scheduled jobs and delivery workflows

