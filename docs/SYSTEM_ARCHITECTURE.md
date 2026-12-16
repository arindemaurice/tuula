# Tuula System Architecture

**Status:** Reviewed architecture baseline  
**Version:** 1.0  
**Product:** Tuula — Smarter Renting. Better Living.  
**Market:** Uganda first; Kampala pilot  
**Architecture style:** API-first modular monolith with shared identity and role-aware clients

## 1. Purpose and scope

This document defines the logical and deployment architecture for Tuula. It translates the product roadmap and requirements into a buildable system design. It is a target architecture, not a statement that the system has already been implemented or security-certified.

Tuula is one rental ecosystem. A person has one account and may hold several roles, belong to several organisations, and receive different permissions over different properties. Android, iOS, Windows and the website use the same backend and canonical data.

## 2. Architecture principles

1. **One identity, many roles:** never encode a user's entire access model in one mutable `user.role` field.
2. **API-first:** clients do not connect directly to the application database.
3. **Modular monolith first:** one deployable Django application with explicit internal module boundaries. Do not introduce microservices before operational evidence justifies them.
4. **Server-side authorisation:** every protected operation checks the actor, action, resource and scope on the server.
5. **Domain separation:** Property, Unit, Listing, Application and Tenancy are different concepts.
6. **Financial auditability:** money records are append-only events with explicit allocations and reversals; balances are derived.
7. **Privacy by default:** collect the minimum necessary data and restrict access to identity documents, agreements and payment details.
8. **Portable infrastructure:** standard PostgreSQL, environment-based configuration, object-storage abstraction and Docker-compatible deployment.
9. **Progressive delivery:** build a complete small workflow before adding the next product stage.
10. **Observable and recoverable:** logs, health checks, backups and tested restoration are part of the design.

## 3. Context and container view

```mermaid
flowchart TB
  subgraph Clients
    WEB[Public and authenticated website]
    MOB[Flutter Android and iOS]
    DESK[Flutter Windows]
  end
  EDGE[HTTPS / DNS / CDN]
  API[Django REST API]
  DB[(PostgreSQL)]
  OBJ[(Private object storage)]
  JOBS[Background jobs - later phase]
  EXT[External providers: email, SMS, Mobile Money]
  WEB --> EDGE
  MOB --> EDGE
  DESK --> EDGE
  EDGE --> API
  API --> DB
  API --> OBJ
  API -. outbox/events .-> JOBS
  JOBS --> DB
  JOBS --> EXT
  API --> EXT
```

The public website may cache public listing pages. Authenticated responses, private documents, tenant records and financial data must not be placed in shared public caches.

## 4. Client applications

### 4.1 Website
- Next.js + TypeScript.
- Public property discovery and SEO-friendly listing pages.
- Authenticated tenant, landlord, manager, agent and administrator workspaces.
- Responsive layout; do not create a separate website backend.
- Deploy on Cloudflare Workers only after validating the chosen Next.js adapter and required features. Cloudflare's current guidance recommends vinext for new Next.js deployments, but it is beta; perform a compatibility check and production-like test before relying on it. A static export is an alternative only if the website deliberately avoids server-rendered/dynamic features.

### 4.2 Mobile
- Flutter for Android and iOS.
- Separate UI and data layers; repository abstractions; view models; dependency injection; immutable UI state and unidirectional data flow.
- Use secure platform storage for refresh/session credentials.
- Mobile apps call the same versioned API as the website.

### 4.3 Windows
- Flutter desktop client.
- Prioritise landlord/property-manager workflows, portfolio administration and reporting.
- Do not fork business rules into the desktop client.

### 4.4 Shared client rules
- Clients may hide unavailable actions for usability, but this is not authorisation.
- API responses use stable IDs and explicit status values.
- Client-side validation improves usability; server-side validation remains authoritative.
- Do not put provider secrets, database credentials or privileged storage keys in client bundles.

## 5. Backend modules and ownership

Django + Django REST Framework, organised by business capability:

| Django app | Owns |
|---|---|
| accounts | User identity, profile, contact verification, sessions |
| organisations | Organisations and organisation lifecycle |
| memberships | Memberships, role assignments and permission grants |
| properties | Property records, addresses and property parties |
| units | Rentable spaces, unit attributes and occupancy status |
| listings | Public listing lifecycle, photos, publication and availability |
| search | Public search, filters and ranking |
| enquiries | Tenant-to-advertiser enquiries |
| viewings | Viewing requests, schedules and outcomes |
| applications | Rental applications and decisions |
| tenancies | Tenancy lifecycle, parties and occupants |
| agreements | Agreement metadata, versions and protected documents |
| finance | Rent charges, deposits, financial events and allocations |
| payments | Payment attempts, provider references, callbacks and reconciliation |
| maintenance | Maintenance requests, assignments and work history |
| inspections | Move-in/move-out inspections and evidence |
| verification | Identity, authority and property-check records |
| trust_safety | Reports, moderation cases, appeals and fraud signals |
| notifications | Notification preferences, templates and delivery records |
| audit | Append-only audit events and administrative actions |
| analytics | Read models and operational reporting |

Each app owns its models, validation and application services. Cross-module access should use explicit services or documented query interfaces, not circular imports or direct manipulation of another app's internals.

## 6. Identity, organisations and permissions

- A User is a human login identity.
- An Organisation represents a landlord business, property management company, agency or service provider.
- An OrganisationMembership connects a user to an organisation.
- A membership may have one or more role assignments.
- A property can have an owner/beneficial-party record and separate management/advertising grants.
- A property-level grant can further restrict what an organisation member may do.
- Tenant status comes from a tenancy relationship, not a permanent global user role.
- Platform administrators have separate, tightly controlled platform-level permissions.

Authorisation decision inputs: actor + action + resource + organisation/property scope + resource state. Deny by default. Check access on every read and write, including nested objects, exports, file downloads and bulk actions.

## 7. Core domain boundaries

- **Property:** physical building, estate or premises.
- **Unit:** independently rentable space within a property; a standalone property may have one unit.
- **Listing:** time-bounded advertisement for a unit. It can be drafted, reviewed, published, paused, marked unavailable, suspended or archived.
- **Enquiry:** expression of interest and communication thread.
- **Viewing:** scheduled visit and outcome.
- **Application:** a candidate's request to rent a unit/listing.
- **Tenancy:** accepted rental relationship for a unit, with landlord/lessor party, tenant parties, dates and agreed terms.
- **Agreement:** legal document/version associated with a tenancy.
- **Rent charge:** amount due under a tenancy schedule.
- **Payment:** evidence that money was received or a payment attempt was made; not the same as a charge.
- **Maintenance request:** operational issue associated with a unit/property and optionally a tenancy.

A listing is not proof of ownership, and a platform verification badge must state exactly what was checked.

## 8. Rental lifecycle and state transitions

```mermaid
flowchart TD
  P[Property created] --> U[Units configured]
  U --> L[Listing drafted]
  L --> V[Review / verification]
  V -->|Approved| PUB[Published]
  V -->|Needs changes| DRAFT[Draft / correction]
  PUB --> E[Enquiry]
  E --> W[Viewing]
  W --> A[Application]
  A -->|Accepted| AG[Agreement]
  A -->|Declined / withdrawn| CLOSED[Application closed]
  AG --> T[Tenancy activated]
  T --> R[Rent schedule and records]
  T --> M[Maintenance and inspections]
  R --> END[Renewal or move-out]
  M --> END
```

Transitions must be explicit and validated by the backend. For example, an application does not itself create a tenancy. A unit must not have overlapping active tenancies unless a specifically modelled shared-occupancy arrangement permits it.

## 9. API and integration boundary

- REST API under `/api/v1/`.
- OpenAPI schema generated from the implementation and checked into CI.
- JSON request/response contract with consistent error envelope.
- Cursor or page-number pagination with bounded page sizes.
- Explicit filtering and ordering allowlists.
- Idempotency keys for operations that may be retried, especially payment initiation and provider callbacks.
- External providers are behind adapters; provider-specific payloads must not leak into domain models.
- Webhooks are authenticated, signature-verified where supported, replay-protected and processed idempotently.

## 10. Background processing

Do not make Redis/Celery a mandatory dependency for the first marketplace release.

Initial release: synchronous core workflows and a durable notification/outbox record.  
Later: add Redis + Celery (or an equivalent managed queue) for reminders, email/SMS delivery, image processing, reconciliation, scheduled availability checks and analytics aggregation. Use retry policies, dead-letter handling and idempotent job handlers. Critical work must not depend on a best-effort free worker.

## 11. Data and file storage

- PostgreSQL is the system of record.
- Property photos and documents live in object storage, not on the API container filesystem.
- Separate public listing media from private identity documents, agreements and evidence.
- Private objects use short-lived signed URLs or authenticated download endpoints.
- Store file metadata, owner, purpose, MIME type, size, checksum, scan status and retention classification.
- Validate file size and content; never trust the filename or client-supplied MIME type.

## 12. Deployment environments

- Local: Docker Compose with PostgreSQL and local object-storage emulator or filesystem adapter.
- Development: shared non-sensitive test data.
- Staging: production-like configuration and separate database/storage.
- Production: isolated credentials, backups, monitoring, access controls and documented recovery.
- No real tenant identity documents or payment data in local development fixtures.

## 13. Quality attributes and acceptance criteria

- Security: tests prove users cannot access another organisation's or property's private records by changing IDs.
- Reliability: critical state changes are transactional and idempotent where retries can occur.
- Consistency: tenancy, listing availability and financial events cannot enter invalid states.
- Maintainability: module ownership and API contracts are documented.
- Portability: app starts locally with documented commands and environment variables.
- Accessibility: responsive layouts, keyboard navigation on web/desktop and readable mobile flows.
- Performance: public search is paginated and indexed; avoid unbounded nested API responses.
- Recoverability: backup and restore procedure is tested before a real pilot.

## 14. Key architecture decisions

| ID | Decision | Rationale |
|---|---|---|
| ADR-001 | Unified application, shared identity | One person may act in multiple roles |
| ADR-002 | Modular Django monolith | Lower operational cost and simpler transactions |
| ADR-003 | PostgreSQL system of record | Relational integrity for rental and financial workflows |
| ADR-004 | Flutter mobile and Windows; Next.js web | Shared API with platform-appropriate clients |
| ADR-005 | Organisation and resource-scoped permissions | Supports multiple landlords, agents and managers safely |
| ADR-006 | Property, Unit, Listing and Tenancy are separate | Correct lifecycle and history |
| ADR-007 | No custody of rent/deposits in MVP | Avoid unnecessary financial and regulatory exposure |
| ADR-008 | Free hosting is for development/demo, not guaranteed production | Free tiers have sleep, quota, pause and backup limitations |

## 15. Source references

- Flutter architecture recommendations: https://docs.flutter.dev/app-architecture/recommendations
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/
- PostgreSQL row security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- OWASP API Security Top 10: https://owasp.org/www-project-api-security/
- Cloudflare Next.js on Workers / vinext: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- Supabase pricing and limits: https://supabase.com/pricing
- Render free-service limitations: https://render.com/docs/free
