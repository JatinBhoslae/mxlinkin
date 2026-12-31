# MXLinkin Product Requirements Document (PRD)

## Executive Summary

MXLinkin is a multi-surface professional networking and growth platform that combines:

- Professional identity and network graph
- Content publishing and engagement
- Messaging and premium outreach
- Recruiting and jobs
- B2B sales enablement
- Learning and credentialing
- Admin governance and compliance controls

The solution is architected for role-based operation across users, recruiters, sales teams, creators, and administrators, with subscription-led monetization and integration-ready APIs.

## Product Vision

Build an integrated professional ecosystem where individuals, companies, recruiters, and revenue teams can:

- Discover high-value opportunities
- Build trusted professional credibility
- Convert relationships into measurable business outcomes
- Operate securely at enterprise scale

## Strategic Positioning

MXLinkin is positioned as an **enterprise-grade professional platform suite** rather than a single-purpose networking app.

Positioning pillars:

- Multi-workflow depth (social + hiring + sales + learning)
- Revenue alignment through tiered premium capabilities
- Admin and moderation control for trusted operation
- Integration readiness (CRM, webhooks, OAuth connectors)

## Problem Statements

1. Professional users lack a single workspace for profile credibility, networking, communication, and opportunity conversion.
2. Recruiters and sales users often rely on fragmented tooling with disconnected data and weak collaboration context.
3. Operator teams need governance, moderation, and compliance capabilities beyond lightweight community tooling.
4. Product owners need monetization controls tied to clear feature entitlements and lifecycle states.

## Personas and Role Types

## Primary Personas

- Professional member
- Creator/content contributor
- Recruiter/hiring manager
- Sales navigator user
- Company admin/brand manager
- Platform administrator/moderator

## Role and Entitlement Layers

| Layer | Mechanism |
|---|---|
| Account status | `ACTIVE`, `SUSPENDED`, `BANNED` |
| Admin authority | `isAdmin` + admin RBAC helpers |
| Commercial tier | `FREE`, `PREMIUM`, `BUSINESS`, `SALES_NAVIGATOR`, `RECRUITER_LITE` |
| Scoped roles | Group and company membership role models |

## Goals by Persona

### Professional Member

- Build profile completeness and credibility
- Discover jobs and connections
- Participate in feed, groups, and messaging

### Recruiter

- Publish roles, review applicants, schedule interviews
- Track candidate lifecycle and metrics

### Sales User

- Discover leads, organize lists, track activities
- Collaborate with team and sync CRM

### Administrator

- Maintain trust and policy compliance
- Resolve reports/appeals, enforce actions, manage feature controls

## Core User Journeys

### Identity to Engagement

1. Sign in / account provisioning
2. Profile enrichment
3. Feed participation and network expansion
4. Messaging and notifications

### Opportunity Conversion

1. Job discovery and application
2. Recruiter screening and interview workflows
3. Sales lead discovery, enrichment, and collaboration

### Governance Lifecycle

1. Report intake
2. Moderation action
3. Appeal review
4. Resolution and audit traceability

## Product Scope by Module

| Module | Core Scope |
|---|---|
| Identity & Profile | Auth, profile data, settings, personalization |
| Social Graph | Connections, follows, recommendations, profile views |
| Feed & Content | Posts, comments, reactions, polls, hashtags, saved items |
| Messaging & Calls | Conversations, messaging states, templates, calls |
| Jobs & Recruiting | Jobs, applications, interviews, assessments, alerts |
| Companies | Company pages, posts, jobs, followers, reviews, culture |
| Sales Navigator | Leads, lists, activities, team sharing, CRM sync |
| Learning | Courses, enrollments, paths, certificates, discussions |
| Notifications | In-app, push/email pathways, preferences |
| Premium & Billing | Plans, subscriptions, payments, feature access |
| Admin & Governance | Moderation, reports, appeals, users, feature flags |
| Analytics & Search | Dashboard analytics, trend intelligence, discovery |
| Compliance | Export/delete workflows, audit-oriented controls |

## Functional Requirements

1. Support authenticated and role-aware access to all protected workflows.
2. Provide robust profile and professional identity lifecycle operations.
3. Provide complete social interaction stack with engagement primitives.
4. Deliver messaging system with read state and premium outreach controls.
5. Support full recruiting pipeline management from posting to interview.
6. Provide sales lead management and collaborative team workflows.
7. Provide learning lifecycle including progress and completion artifacts.
8. Provide admin moderation controls and operational reporting.
9. Provide billing and subscription lifecycle handling with plan enforcement.
10. Provide integration surfaces for CRM, webhooks, OAuth connectors.

## Non-Functional Requirements

- Security and authentication hardening
- API scalability and maintainability
- Structured observability and operational diagnostics
- Data governance for export/deletion and trust controls
- Configurable deployment and environment readiness

## Success Metrics and KPI Families

### User and Engagement

- Active users by tier
- Profile completeness progression
- Content engagement rates
- Messaging response rates

### Revenue and Conversion

- Premium conversion by tier
- InMail usage and depletion behavior
- Recruiter/sales module adoption

### Operational Trust

- Moderation resolution times
- Appeal closure rates
- Security incident reduction trends

### Product Efficiency

- Time-to-publish (content/jobs/campaigns)
- Workflow completion rates across jobs, sales, learning

## Monetization and Packaging Model

Core commercial mechanics:

- Tier-based feature access
- Subscription status lifecycle
- Communication credits (InMail)
- Plan-linked advanced capabilities (sales/recruiter analytics and tooling)

Monetization intent:

- Reduce low-value free saturation
- Increase high-intent feature adoption through clear entitlement boundaries

## Admin and Operator Requirements

- Centralized user, content, and trust operations
- Feature flag control plane
- Report and appeal management
- Subscription visibility and intervention controls
- IP and abuse response tools

## Privacy, Compliance, and Governance Requirements

- User data export capability
- Account deletion request handling
- Audit-capable moderation/administrative actions
- Sensitive workflow protection and production secret controls

## Edge Cases and Governance Needs

- Abuse vectors in auth and outreach workflows
- Signed webhook enforcement and third-party event trust
- Premium entitlement race conditions
- Data consistency across SQL-backed and Prisma-backed governance models

## Platform Maturity and Scope Expectation

MXLinkin demonstrates:

- Broad module maturity across core professional workflows
- Significant API depth for expansion and integrations
- Commercially viable entitlement architecture
- Operator and governance readiness for serious deployments

## PRD Conclusion

MXLinkin’s product scope supports enterprise-grade buyer expectations: cross-functional breadth, strong role separation, monetization fit, trust controls, and extensibility. It is suitable for teams seeking a configurable professional platform with integrated user growth, hiring, and revenue workflows in a single solution.

