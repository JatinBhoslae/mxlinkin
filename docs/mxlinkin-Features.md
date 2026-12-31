# MXLinkin Master Feature Catalogue

## Executive Summary

MXLinkin is a high-breadth professional platform with deep module coverage across networking, content, communication, recruiting, sales, learning, monetization, and governance.  

This catalogue lists user-visible and system-backed capabilities that are **Included**, **Supported**, **Configuration required**, or **Integration required** based on implementation patterns in the codebase.

## Platform at a Glance

| Platform Area | Status |
|---|---|
| Web application | Included |
| Admin/operator console | Included |
| API platform | Included |
| Mobile/PWA-capable experience | Included |
| Subscription and billing | Included |
| CRM/ATS/OAuth integrations | Supported (Integration required) |
| Security/compliance operations | Included (hardening configuration required) |

## High-Level Capability Matrix

| Capability | End User | Recruiter | Sales | Admin | API/Automation |
|---|---:|---:|---:|---:|---:|
| Profile and identity | ✅ | ✅ | ✅ | ✅ | ✅ |
| Networking graph | ✅ | ✅ | ✅ | ✅ | ✅ |
| Feed and content | ✅ | ✅ | ✅ | ✅ | ✅ |
| Messaging and calls | ✅ | ✅ | ✅ | ✅ | ✅ |
| Jobs and applications | ✅ | ✅ | ◑ | ✅ | ✅ |
| Company management | ✅ | ✅ | ✅ | ✅ | ✅ |
| Sales navigator workflows | ◑ | ◑ | ✅ | ✅ | ✅ |
| Learning and credentials | ✅ | ✅ | ✅ | ✅ | ✅ |
| Billing and tiering | ✅ | ✅ | ✅ | ✅ | ✅ |
| Moderation and governance | ◑ | ◑ | ◑ | ✅ | ✅ |

## Feature Breakdown by Module

## 1) Identity, Account, and Profile

- Credentials and OAuth-supported authentication
- Session-based protected routes
- Profile core and extended sections (experience, education, skills, language, projects, volunteer, honors, publications, patents)
- Profile settings, visibility, and personalization
- Badges and profile analytics indicators

Commercial relevance:

- Drives conversion from first login to professional profile maturity
- Forms trust baseline for recruiting and sales interactions

## 2) Social Network and Discovery

- Connection requests and relationship states
- Follow system
- Profile recommendations and suggested users
- Alumni/network exploration routes
- Interest/newsletter/community discovery surfaces

Commercial relevance:

- Increases network effects and retention
- Expands value of premium discovery features

## 3) Feed, Content, and Engagement

- Post creation and publishing
- Commenting, reactions, sharing
- Mentions and hashtags
- Poll creation and voting
- Saved posts and collections
- Rich media and uploads
- Scheduled content pathways

Commercial relevance:

- Supports creator and thought-leadership workflows
- Generates engagement telemetry for analytics products

## 4) Messaging and Communication

- Conversation creation and participant management
- Message send/read and reaction states
- Attachments and templates
- InMail-like premium outreach with credit controls
- Audio/video calling pathways (feature-flag and tier aware)

Commercial relevance:

- Converts network presence into direct business conversations
- Supports premium communication monetization

## 5) Jobs, Recruiting, and Hiring

- Job posting and job lifecycle management
- Job search and filtering
- Saved jobs and job alerts
- Candidate applications and status transitions
- Interview and assessment workflows
- Recruiter preferences and candidate saving

Commercial relevance:

- Expands platform utility into hiring funnel ownership
- Supports recruiter-tier monetization and enterprise packages

## 6) Company and Employer Branding

- Company pages and profile management
- Company followers and admin membership
- Company posts and engagement
- Company job publishing and application tracking
- Culture and testimonial modules
- Employee highlight and review support

Commercial relevance:

- Enables employer brand narratives
- Increases B2B product footprint beyond individual users

## 7) Sales Navigator and Revenue Intelligence

- Lead entities and activity tracking
- Lead lists and shared team views
- Sales search and note-taking
- Sales tagging and segmentation
- Team membership and collaboration workflows
- CRM integration models and sync logs

Commercial relevance:

- Provides high-value B2B workflow depth
- Supports premium enterprise positioning for GTM teams

## 8) Learning and Credentialing

- Course and lesson structures
- Enrollment and progress tracking
- Certificates
- Learning paths
- Discussions, replies, and votes
- Course ratings/resources/notes
- Assignment and peer review flows

Commercial relevance:

- Increases stickiness through professional development use cases
- Supports partner or premium content monetization strategies

## 9) Surveys and Research

- Survey authoring with multiple question types
- Access mode controls
- Response lifecycle and analytics
- Sharing and campaign distribution

Commercial relevance:

- Enables embedded research and feedback monetization opportunities
- Supports product-led and community intelligence use cases

## 10) Analytics, Reporting, and Trends

- Profile, post, and job analytics models
- Trending topics and metric tracking
- Influencer and sentiment-linked analytics models
- Alerting model set for trend/opportunity signaling

Commercial relevance:

- Supports premium insights packages
- Enables operator reporting and stakeholder dashboards

## 11) Monetization and Subscription

- Multi-tier premium model (`FREE`, `PREMIUM`, `BUSINESS`, `SALES_NAVIGATOR`, `RECRUITER_LITE`)
- Subscription lifecycle tracking
- Payment tracking and methods
- Tier-aware feature access enforcement
- InMail credit wallet and usage logs

Commercial relevance:

- Clear monetization architecture with package-ready controls

## 12) Admin and Operator Features

- Admin dashboard and modular admin pages
- User role/status interventions
- Reports and moderation action workflows
- Appeals handling
- Feature flag control panel
- Subscription and trust operations
- IP ban and anti-abuse pathways

Commercial relevance:

- Reduces operational overhead for policy and trust teams
- Improves enterprise procurement confidence

## 13) Security, Privacy, and Governance

- Security header and auth hardening patterns
- Upload safety controls
- Webhook signature verification
- GDPR export and deletion pathways
- Moderation and audit-capable models

Commercial relevance:

- Supports enterprise trust and regulated deployment narratives

## 14) Integration and Extensibility

- Stripe billing webhooks
- Salesforce and HubSpot webhook pathways
- ATS integration modules
- OAuth contacts import connectors
- Outbound webhook subscription support

Status language:

- Core webhook and connector architecture: **Supported**
- External service operation: **Integration required**

## 15) Automation and Workflow Orchestration

- Cron-driven route family for scheduled processing
- Notification digest and maintenance tasks
- Search/trending sync operations
- Scheduled publishing support
- Job queue utilities

Status:

- Included with deployment-specific scheduler requirements

## Full Feature Breakdown by Role

| Role | Included Capabilities |
|---|---|
| Professional Member | Profile, network, feed, messaging, jobs, learning, notifications, saved content |
| Creator | Rich content, media, polling, scheduling, analytics-aware engagement |
| Recruiter | Job publishing, candidate pipeline, interviews/tests, recruiter preferences |
| Sales User | Leads, lists, notes, search, CRM-linked workflows, team collaboration |
| Company Admin | Company profile/posts/jobs/followers/culture workflows |
| Platform Admin | User governance, moderation, appeals, feature flags, trust controls |

## Web App Features

- Deep route coverage across all major modules
- Responsive layouts and user role flows
- Premium upgrade pathways and prompts
- Dedicated admin experience

## Mobile App / PWA Features

- Manifest-based installable experience
- Service worker and offline route support
- Push and background-ready architecture patterns
- API-based parity foundation for mobile clients

## Subscription and Tier-Based Feature Controls

| Feature Class | FREE | PREMIUM | BUSINESS | SALES_NAVIGATOR | RECRUITER_LITE |
|---|---|---|---|---|---|
| Core profile/network/feed | Included | Included | Included | Included | Included |
| Advanced outreach limits | Limited | Expanded | Expanded | Expanded | Expanded |
| Sales workflows | Limited | Supported | Supported | Included | Limited |
| Recruiter workflows | Limited | Supported | Supported | Supported | Included |
| Advanced analytics/search | Limited | Supported | Included | Included | Included |

## Search, Filter, Reporting, and Export

- Global and advanced search routes
- Jobs/sales/search filtering and segmentation
- Analytics model coverage
- Data export and compliance operations

## White-Label, Branding, and Configuration

- Operator-configurable feature flags
- Environment-dependent integration enablement
- Customization available for deployment branding and packaging strategy

## Industry and Use-Case Fit

| Use Case | Fit |
|---|---|
| Professional networking platform | Strong |
| Recruiting marketplace and ATS-adjacent workflows | Strong |
| Sales intelligence and outreach platform | Strong |
| Learning/community professional ecosystem | Strong |
| Enterprise internal talent + growth platform | Supported (Customization available) |

## Why Major Modules Matter Commercially

- **Network + Content**: user growth and engagement flywheel
- **Messaging + InMail**: conversion and monetized communication
- **Jobs + Recruiting**: B2B acquisition and retention channel
- **Sales Navigator**: premium revenue expansion with team value
- **Learning**: long-term retention and recurring utility
- **Admin/Governance**: enterprise readiness and trust assurance

## Feature Catalogue Conclusion

MXLinkin provides a genuinely broad and deep feature foundation. The platform is commercially positioned to support multiple customer segments with clear tiering, strong module breadth, and operator control surfaces that move it beyond a basic social application into enterprise product territory.

