# MXLinkin Developer & Security Handbook

## 1) Developer Summary

MXLinkin is a Next.js + Prisma professional platform with a large route surface and broad domain model coverage. This handbook provides implementation-facing guidance across architecture, setup, API behavior, integration, deployment, and security controls.

## 2) Project Structure Overview

High-level layout:

- `app/` – web routes and API handlers
- `app/api/` – backend route families
- `lib/` – business services, auth/security helpers, integrations, analytics, compliance utilities
- `prisma/` – schema and migrations
- `public/` – PWA assets, service worker files
- root config – `next.config.ts`, `vercel.json`, `Dockerfile`, `instrumentation.ts`

## 3) Setup and Environment Overview

Core setup dependencies:

- Node runtime
- PostgreSQL
- Prisma migrations/client generation

Environment required for production:

- auth secrets and canonical URL
- database URL
- JWT secret
- billing/integration secrets if corresponding modules are enabled

Recommended setup sequence:

1. Install dependencies
2. Generate Prisma client
3. Apply schema/migrations
4. Configure auth and security envs
5. Run app and verify health endpoints

## 4) Authentication Model

Authentication stack:

- NextAuth credentials/OAuth support
- session-driven web auth
- API auth helper for session-first + bearer fallback

Key files:

- `auth.ts`
- `app/api/auth/[...nextauth]/route.ts`
- `lib/api-auth.ts`

## 5) Authorization Model

Authorization layers:

- route auth guard (`session?.user?.id`)
- admin checks (`admin-rbac`, admin helpers)
- premium feature checks (`premium-middleware`)
- ownership checks in secure route wrapper

For new sensitive endpoints, apply:

- auth + role/tier check + ownership check + validation + rate limit.

## 6) Session, Token, API Key, and OAuth Model

- Session persistence via NextAuth strategy
- JWT verification helpers in security/auth libs
- API key model available (`ApiKey`) for developer-style integrations
- OAuth connector models (`OAuthConnection`) support provider-linked workflows

Configuration required:

- never run production without hardened auth/JWT secrets

## 7) API Architecture and Route Family Map

Key families:

- `auth`, `account`, `security`
- `profile`, `users`, `network`, `feed`, `posts`
- `messaging`, `notifications`, `inmail`, `calls`
- `jobs`, `recruiter`, `companies`, `applications`
- `sales`, `crm`, `integrations`
- `learning`, `courses`, `surveys`
- `premium`, `billing`, `payments`
- `admin`, `enterprise`
- `gdpr`, `data/export`, `cron`, `webhooks`

## 8) Request/Response Conventions

Observed conventions:

- JSON payloads and route-specific status codes
- 401 for missing auth on protected routes
- route-level validation and error messaging by module
- dynamic route params for resource and action scopes

Recommendation:

- standardize response envelopes for all new APIs (`success`, `data`, `error`, `meta`) to improve client consistency.

## 9) Validation and Error Handling

Validation tools:

- Zod in auth and selected modules
- utility validation helpers in `lib`

Error handling:

- route-local `try/catch` patterns are common
- logging is mixed (`console.error` and helper-based logging)

Recommendation:

- use centralized validator and logger wrappers for all mutation endpoints.

## 10) Rate Limiting and Abuse Prevention

Available controls:

- `lib/rate-limit.ts`
- security wrapper with rate-limit integration
- moderation and IP-ban models for abuse response

Implementation note:

- expand mandatory rate limits for auth, messaging, search, admin write routes.

## 11) Webhooks, Events, and Async Flows

Inbound webhooks:

- Stripe
- Salesforce
- HubSpot

Outbound:

- webhook subscription and delivery tracking routes

Async/scheduled:

- cron route family with `CRON_SECRET`
- scheduled publish and digest/trend/cleanup workflows

## 12) Jobs, Queues, and Cron Architecture

- In-process queue utility supports async tasks (email, notification, analytics, cleanup, indexing)
- Cron endpoints trigger recurring backend operations
- Client offline queue supports deferred request replay

Production recommendation:

- move critical queue operations to distributed queue infra when scaling.

## 13) DB Model Interpretation for Developers

Guidance:

- treat `User` as root identity anchor
- prefer module-specific services to avoid cross-domain query sprawl
- use enum states for lifecycle transitions
- align Prisma and SQL migration-backed operational tables with governance checks

Important model families:

- social/content (`Post*`, `Comment*`, `Reaction*`)
- hiring (`Job*`, `Interview*`, `Assessment*`)
- sales (`Lead*`, `Sales*`, `Crm*`)
- learning (`Course*`, `LearningPath*`, `Survey*`)
- governance (`Report`, `ModerationLog`, `Appeal`, `IpBan`)

## 14) File and Media Handling

Included controls:

- upload type/size validation
- file signature validation
- dangerous content pattern checks
- secure naming strategy
- S3 presigned upload constraints

Developer rule:

- never bypass upload validation logic in new media endpoints.

## 15) Search and Indexing Behavior

Current approach:

- DB-backed search and advanced filtering routes
- trend/search sync cron pathways
- service-layer abstractions for search evolution

For scaling:

- adopt external indexing service for heavy query workloads if needed.

## 16) Mobile/Web Parity Notes

Parity status:

- web-first implementation with responsive/PWA support
- mobile parity foundation through APIs and service-worker-enabled UX

Native extension is supported through API reuse but is deployment-specific.

## 17) Deployment Steps and Environment Configuration

Deployment sequence:

1. Provision DB and env secrets
2. Apply Prisma migrations
3. Build app (`next build`)
4. Start runtime (`next start`)
5. Configure webhooks/cron and integration credentials
6. Validate with health/liveness endpoints

Deployment options:

- Node runtime
- Docker
- Vercel

## 18) Observability, Monitoring, and Health Checks

Included:

- `app/api/health`
- `app/api/live`
- Sentry instrumentation
- logger and audit utilities

Recommended:

- standardized structured logs
- dashboarded metrics and alerting pipeline

## 19) Security Architecture

Core security building blocks:

- auth/session framework
- RBAC and tier checks
- secure route wrapper pattern
- upload safety checks
- webhook signatures
- security headers
- environment validation

## 20) VAPT-Aligned Controls

| Control Category | Implementation State |
|---|---|
| Access control | Included |
| Input/file safety | Included |
| Token/session hardening | Included (env hardening required) |
| Webhook integrity | Included |
| Abuse controls | Supported |
| Audit/moderation | Included |
| Data rights handling | Included |

## 21) Privacy, Retention, Export, Deletion

Included:

- data export routes
- deletion request flows
- compliance utilities and audit hooks

Configuration required:

- enforce retention schedules and deletion processors in production jobs

## 22) Integration Patterns

Integration classes:

- payment/billing webhooks
- CRM webhooks
- ATS connectors
- OAuth imports
- outbound event subscriptions

Integration required:

- provider credentials, callback URLs, and signature secrets.

## 23) Extension and Customization Guidance

When extending:

- keep domain routes modular
- enforce policy middleware consistently
- add enum states intentionally and document transitions
- prefer service-layer abstractions for cross-module logic
- update admin surfaces for any new operator-sensitive workflow

## 24) Configuration Required Technical Areas

- `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `JWT_SECRET`
- DB and Prisma runtime config
- Stripe keys + webhook secret
- OAuth provider credentials
- `CRON_SECRET`
- S3/media settings when object storage is enabled
- CORS and security-env policies for production domains

## 25) Engineering Readiness Conclusion

MXLinkin is engineering-ready for complex professional platform deployments, with strong baseline architecture and broad module coverage.  

For enterprise-grade production, teams should complete:

- policy standardization (security wrapper + rate limit adoption),
- secret governance and environment hardening,
- scheduler and queue reliability enhancements,
- and observability centralization.

With these practices, the platform supports robust implementation, integration, and long-term maintainability.

