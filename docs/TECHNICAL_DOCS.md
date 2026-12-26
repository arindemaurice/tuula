# Tuula — Technical Docs

> Consolidated documentation. Merged from: SYSTEM_ARCHITECTURE.md, ARCHITECTURE_DECISIONS.md, DATABASE_DESIGN.md, DATABASE_ERD.md, API_SPECIFICATION.md, ROLE_PERMISSION_MATRIX.md, SECURITY_ARCHITECTURE.md, SECURITY_FINDINGS.md, DEPLOYMENT_ARCHITECTURE.md, OPERATIONS_RUNBOOK.md, TESTING_STRATEGY.md, TEST_RESULTS.md


---

<!-- Source: SYSTEM_ARCHITECTURE.md -->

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


---

<!-- Source: ARCHITECTURE_DECISIONS.md -->

# Tuula Architecture Decision Records

This register records decisions that affect the system's long-term shape. Decisions may be superseded, but changes must be documented rather than silently contradicted.

## ADR-001: One unified application and identity

**Status:** Accepted  
**Decision:** Tuula uses one account identity across tenant, landlord, property manager, agent, caretaker, service provider and administrator experiences. Users may hold multiple roles and organisation memberships.  
**Reason:** People may rent property while owning or managing other property. Separate accounts would fragment history and create duplicate identities.  
**Consequence:** Permissions must be scoped to organisation, property and resource; a global role field is insufficient.

## ADR-002: Modular monolith for the initial backend

**Status:** Accepted  
**Decision:** Use Django + Django REST Framework as one deployable modular monolith.  
**Reason:** Lower hosting and operational complexity, easier transactions and faster iteration for a small team.  
**Consequence:** Define module ownership and service boundaries; avoid circular dependencies. Reconsider service extraction only when measured scaling or team boundaries justify it.

## ADR-003: PostgreSQL as system of record

**Status:** Accepted  
**Decision:** Use PostgreSQL for canonical business data.  
**Reason:** Relational integrity, transactions, constraints and mature ecosystem suit property, tenancy and financial relationships.  
**Consequence:** Database migrations, constraints and backup/restore are critical release artefacts.

## ADR-004: Shared API across clients

**Status:** Accepted  
**Decision:** Website, Android, iOS and Windows clients use the same versioned REST API.  
**Reason:** Prevents business logic and data from diverging across platforms.  
**Consequence:** API contracts and backwards compatibility require deliberate management.

## ADR-005: Flutter for native clients; Next.js for website

**Status:** Accepted as product direction  
**Decision:** Flutter for Android, iOS and Windows; Next.js + TypeScript for the website.  
**Reason:** Cross-platform native client strategy plus a web framework suitable for public discovery and authenticated portals.  
**Consequence:** iOS build/signing needs macOS/Xcode. Hosting adapter compatibility must be tested before selecting a production deployment path.

## ADR-006: Separate Property, Unit, Listing and Tenancy

**Status:** Accepted  
**Decision:** Model the physical property, rentable unit, advertisement and legal rental relationship as distinct records.  
**Reason:** Listings change over time; units can be re-advertised; tenancies are historical and must not be overwritten by new adverts.  
**Consequence:** Availability and tenancy activation need explicit transactional rules.

## ADR-007: Organisation and resource-scoped access

**Status:** Accepted  
**Decision:** Use memberships plus property/resource grants rather than a single global role.  
**Reason:** A manager or agent may work for multiple owners and have different access to each property.  
**Consequence:** Every endpoint, file access and background job must apply scope checks.

## ADR-008: No custody of customer funds in the MVP

**Status:** Accepted for initial releases  
**Decision:** Start with recording manually verified payments and receipts; do not hold rent or deposits on behalf of users.  
**Reason:** Reduces payment, safeguarding and regulatory complexity while validating the product.  
**Consequence:** Mobile Money integrations must be provider-authorised, reconciled and introduced in a later phase.

## ADR-009: Free infrastructure is for development and demos

**Status:** Accepted  
**Decision:** Free-tier services may host early prototypes and demos, not provide a production reliability promise.  
**Reason:** Render free services sleep and use ephemeral filesystems; free database offerings may pause, expire or lack automatic backups.  
**Consequence:** Use portable PostgreSQL, external object storage, environment separation and a planned upgrade before real pilot data.

## ADR-010: Flutter application architecture

**Status:** Accepted  
**Decision:** Separate UI and data layers; use repositories, view models, dependency injection and unidirectional data flow.  
**Reason:** Aligns with Flutter's current official recommendations and improves testability.  
**Consequence:** Keep widgets focused on presentation and test repositories/view models independently.

## ADR-011: PostgreSQL RLS is defence in depth, not the sole permission system

**Status:** Accepted  
**Decision:** Enforce permissions in Django services/querysets and tests. Add PostgreSQL Row-Level Security only with a restricted runtime database role and tested policies.  
**Reason:** PostgreSQL table owners and BYPASSRLS roles can bypass row security; careless configuration creates false confidence.  
**Consequence:** RLS implementation requires a separate design and security tests.

## ADR-012: Next.js hosting adapter remains a deployment validation gate

**Status:** Accepted  
**Decision:** Target Cloudflare Workers for low-cost website hosting, but validate vinext compatibility before adoption because Cloudflare currently labels it beta.  
**Reason:** Tuula's public marketplace benefits from dynamic rendering, but framework/runtime compatibility must be proven.  
**Consequence:** Do not lock the app to unsupported platform APIs; retain a portable Next.js application and documented fallback.

## ADR-013: Financial records are append-only events

**Status:** Accepted  
**Decision:** Model charges, payments, allocations, deposits, reversals and adjustments as distinct auditable records. Derive balances; do not silently overwrite confirmed financial history.  
**Reason:** Supports partial payments, advance payments, reconciliation and dispute resolution.  
**Consequence:** Financial service operations must be transactional, idempotent and thoroughly tested.

## ADR-014: Personal workspace for individual landlords (resolves DB Q1)

**Status:** Accepted  
**Decision:** Individual landlords automatically receive a personal `Organisation` (`type=individual`) so all property, permission, and financial scoping uses one uniform organisation-scoped model.  
**Reason:** Avoids dual code paths for individual vs corporate landlords while preserving `PropertyParty` for ownership/beneficial records.

## ADR-015: Occupants, rental frequencies, and UGX-first currency (resolves DB Q2–Q4)

**Status:** Accepted  
**Decision:** Support one primary tenant plus explicit `TenancyOccupant` records per tenancy; support `monthly`, `weekly`, `quarterly`, and `termly` rent frequencies; store integer amounts with explicit ISO `currency` (enforcing `UGX` in the pilot).  
**Reason:** Fits Ugandan residential, muzigo, and hostel workflows without floating-point rounding errors.

## ADR-016: Portable location indexing before PostGIS (resolves DB Q5)

**Status:** Accepted  
**Decision:** Use indexed `district`, `neighbourhood`, and decimal `latitude`/`longitude` fields in the initial schema rather than requiring PostGIS.  
**Reason:** Ensures portability across all PostgreSQL tiers and local/CI environments.

## ADR-017: Authentication mechanism for web and native clients

**Status:** Accepted  
**Decision:** Use `djangorestframework-simplejwt` with short-lived access tokens and rotating/blacklisted refresh tokens for API/Flutter clients, paired with HttpOnly SameSite cookies via the Next.js server/BFF layer for browser sessions.  
**Reason:** One Django user directory serves all clients securely without duplicating auth providers.


---

<!-- Source: DATABASE_DESIGN.md -->

# Tuula Database Design

**Status:** Logical schema baseline; physical migrations are not yet implemented  
**Database:** PostgreSQL  
**Identifier strategy:** UUID primary keys  
**Timezone:** Store timestamps in UTC; display in the user's local timezone  
**Currency:** Store monetary values as integer whole-currency units with an explicit ISO currency code; never use floating-point values.

## 1. Design rules

1. Normalise core transactional data. Add denormalised read models only for measured performance needs.
2. Use foreign keys, unique constraints, check constraints and indexes to protect invariants.
3. Use `created_at` and `updated_at` consistently; add `created_by_id` and `updated_by_id` for sensitive business records where appropriate.
4. Soft deletion is not a substitute for a retention policy. Use explicit archived/status fields for business lifecycle and controlled deletion/anonymisation for personal data.
5. Never use a user-supplied ID as proof of access.
6. All tenant/organisation-scoped queries must be scoped in application services and tested. PostgreSQL RLS may provide defence in depth, but only if the runtime DB role and policies are configured correctly. Table owners and roles with BYPASSRLS can bypass policies; do not assume RLS protects queries executed as the table owner.
7. Use explicit status enums/choices with documented transitions.
8. Protect private files outside the relational database; persist only metadata and storage keys.

## 2. Main entity groups

### Identity and access
- `users`: login identity, normalised unique email/phone where verified, password hash, account status, last login.
- `user_profiles`: display name and non-authentication profile details.
- `contact_verifications`: channel, destination hash/reference, verification state, expiry and verified timestamp. Never store raw one-time codes.
- `organisations`: organisation type, legal/display name, status and contact details.
- `organisation_memberships`: user, organisation, membership status, invited/accepted timestamps.
- `membership_roles`: membership and role code.
- `permission_grants`: membership, optional property scope, permission code, granted by, expiry and revocation.
- `platform_role_assignments`: tightly controlled platform-wide roles, separate from ordinary organisation roles.

### Property and marketplace
- `properties`: property type, public address/location fields, coordinates where appropriate, description and status.
- `property_parties`: property, party type (owner/lessor/representative), person or organisation reference, authority basis, verification state and validity dates.
- `property_management_grants`: property, organisation/user manager, scope, permission set, validity dates and grantor.
- `units`: property, unit code, type, floor/bedroom/bathroom counts, size where known, occupancy/availability state.
- `listings`: unit, advertiser party, headline, description, rent, deposit, currency, availability date, status, published/expiry/last-confirmed timestamps.
- `listing_media`: listing, storage object, display order, caption, moderation/scan state.
- `listing_status_events`: listing, previous/new status, actor, reason and timestamp.
- `saved_listings`: user and listing, unique pair.
- `listing_reports`: listing snapshot/reference, reporter, reason code, details, status and created timestamp.
- `moderation_cases`: report/listing, assigned moderator, decision, rationale and timestamps.
- `moderation_actions`: case, action, actor, reason, duration and appeal outcome.

### Enquiries and rental process
- `enquiries`: listing, tenant/user, advertiser party, message, status.
- `viewings`: enquiry/listing, requester, proposed/confirmed time, status and outcome.
- `applications`: listing and unit, applicant, status, submitted/decided timestamps.
- `application_documents`: application, private file reference, document type and access policy.
- `tenancies`: unit, responsible lessor/organisation, start/end dates, rent terms, billing frequency, due day, deposit terms, status.
- `tenancy_parties`: tenancy, user/organisation party, role (tenant, co-tenant, lessor, authorised representative).
- `tenancy_occupants`: tenancy, occupant reference, occupancy dates and consent/record basis.
- `agreements`: tenancy, version, storage object, status, signed timestamps and parties; preserve prior versions.
- `inspections`: tenancy/unit, type (move-in, periodic, move-out), date, inspector and report.
- `inspection_items`: inspection, room/asset, condition, notes and evidence references.

### Finance and payments
- `rent_charges`: tenancy, period start/end, due date, amount, currency, status.
- `payment_attempts`: payer, tenancy/charge reference, provider, amount, currency, idempotency key, provider reference and state.
- `payments`: confirmed receipt record, payer, payee, amount, currency, method, reference, received timestamp and verification source.
- `financial_events`: append-only event such as charge, payment received, deposit received, refund, reversal or adjustment.
- `financial_allocations`: allocation of a payment/event to one or more charges/deposit obligations.
- `provider_webhook_events`: provider, unique provider event ID, signature verification result, payload hash, processing state and timestamps. Store only necessary payload data with restricted access.
- `receipts`: receipt number, payment, issuer, issue timestamp and immutable rendered-document reference.
- `expenses`: property/unit, category, amount, currency, date, payee and evidence.
- `deposit_records`: tenancy, agreed amount, receipt/refund/deduction events and supporting evidence. Do not silently overwrite the original deposit amount.

### Operations and trust
- `maintenance_requests`: property/unit/tenancy, requester, category, description, urgency and status.
- `maintenance_assignments`: request, assigned user/provider, acceptance and completion timestamps.
- `maintenance_updates`: request, actor, update, evidence and timestamp.
- `verification_records`: subject type/id, check type, result, evidence reference, reviewer/provider, checked_at and expires_at.
- `audit_events`: actor, action, resource type/id, organisation/property scope, request correlation ID, timestamp and redacted metadata.
- `notifications`: recipient, channel, template, delivery status, sent timestamp and provider reference.
- `notification_preferences`: user, channel and category preferences.
- `outbox_events`: event type, aggregate ID, payload version, created/processed timestamps and retry state. Introduce for reliable asynchronous delivery when workers are added.

## 3. Core relationships

```mermaid
erDiagram
  USERS ||--o{ ORGANISATION_MEMBERSHIPS : joins
  ORGANISATIONS ||--o{ ORGANISATION_MEMBERSHIPS : has
  ORGANISATION_MEMBERSHIPS ||--o{ MEMBERSHIP_ROLES : receives
  PROPERTIES ||--o{ UNITS : contains
  PROPERTIES ||--o{ PROPERTY_PARTIES : has
  PROPERTIES ||--o{ PROPERTY_MANAGEMENT_GRANTS : delegates
  UNITS ||--o{ LISTINGS : advertised_as
  LISTINGS ||--o{ ENQUIRIES : receives
  LISTINGS ||--o{ VIEWINGS : has
  LISTINGS ||--o{ APPLICATIONS : receives
  UNITS ||--o{ TENANCIES : rented_under
  APPLICATIONS ||--o| TENANCIES : may_create
  TENANCIES ||--o{ TENANCY_PARTIES : includes
  TENANCIES ||--o{ AGREEMENTS : documented_by
  TENANCIES ||--o{ RENT_CHARGES : generates
  PAYMENTS ||--o{ FINANCIAL_ALLOCATIONS : allocated
  RENT_CHARGES ||--o{ FINANCIAL_ALLOCATIONS : settled_by
  UNITS ||--o{ MAINTENANCE_REQUESTS : has
```

## 4. Important constraints and indexes

Implement and test at least the following:

- Unique normalised verified email and/or phone according to the chosen account policy.
- Unique `(user_id, organisation_id)` membership.
- Unique `(user_id, listing_id)` saved listing.
- Unique unit code within a property where unit codes are used.
- A partial unique index to prevent more than one currently published listing for the same unit, unless product rules explicitly support multiple independent offers.
- Check rent, deposit and payment amounts are non-negative; enforce positive amounts for actual payment events.
- Foreign keys must prevent deleting records that are referenced by active tenancies or financial history.
- Unique idempotency key within the relevant actor/provider operation scope.
- Unique provider + provider event ID for webhook de-duplication.
- Unique receipt number within the issuer/organisation scope.
- Index listing status + publication date; unit property ID; property location/search fields; enquiry/application/tenancy status; rent due date; audit resource and timestamp.
- Add geospatial indexing only after choosing a supported PostGIS deployment and validating provider availability.

## 5. Tenancy overlap and availability

A unit's availability must be derived from its active tenancy and listing state, not trusted from a free-text field.

Before activating a tenancy:
1. Lock or otherwise safely serialise the unit's tenancy state inside a database transaction.
2. Check for conflicting active tenancy date ranges.
3. Validate the application/approval and required agreement state.
4. Create tenancy and initial schedule records atomically.
5. Update unit/listing availability and write audit events.

PostgreSQL exclusion constraints over date ranges can provide a strong overlap guarantee where the schema and tenancy model support them. Evaluate this during physical schema design. Shared or co-tenant occupancy must be represented explicitly, not by creating overlapping independent leases accidentally.

## 6. Financial data integrity

- Store monetary amounts as integers in the currency's smallest supported unit; for the initial UGX-only release, use whole UGX amounts and an explicit `UGX` currency code. Do not use float/double.
- A rent charge represents an amount due; a payment represents money received; an allocation connects the two.
- Partial payments are multiple allocations against one charge.
- Advance payments may be held as unapplied credit until allocated.
- Reversals and corrections create new linked events; never rewrite or delete a confirmed payment.
- Derive outstanding balance from charges, allocations, credits and reversals.
- Do not claim a Tuula receipt is an official URA/EFRIS fiscal receipt unless a compliant integration is implemented and authorised.
- Keep deposits distinguishable from rent income and record deductions/refunds with reasons and evidence.
- Provider callback processing must be idempotent and reconciled against provider transaction status.

## 7. Personal data, files and retention

- Separate public listing media from private identity, application, agreement and dispute evidence.
- Avoid duplicating identity document numbers into logs or analytics.
- Restrict access to sensitive documents by explicit purpose and resource relationship.
- Record consent/legal basis and retention classification where required.
- Define deletion, anonymisation, legal hold and correction workflows before collecting sensitive data at scale.
- Keep backups encrypted and access-controlled; test restore.

## 8. Migration strategy

- Django migrations are the authoritative schema history.
- Review generated migrations before merge.
- Use forward-compatible expand/migrate/contract changes for deployed environments.
- Do not edit production data manually without a reviewed migration or audited operational procedure.
- Seed only synthetic demo data; never commit secrets or real user records.

## 9. Open questions before physical migrations

1. Whether an individual landlord is represented as a personal organisation or as a direct property party with a personal workspace.
2. Whether a unit can have multiple concurrent occupants under one tenancy in the first release.
3. Exact supported rental frequencies and proration rules.
4. Whether the first pilot needs multiple currencies or UGX only.
5. Whether PostGIS is available on the selected database tier.
6. Exact legal document signing and retention process after Ugandan legal review.

These questions do not block the logical architecture, but they must be resolved before final migrations.


---

<!-- Source: DATABASE_ERD.md -->

# Tuula Entity-Relationship Diagram (ERD)

**Canonical Schema:** `docs/DATABASE_DESIGN.md`  
**Primary Keys:** UUIDv4 (`UUIDField`) across all domain tables  
**Monetary Fields:** `BigIntegerField` (whole UGX) + explicit `currency` ISO code (`UGX`)  
**Timestamps:** UTC `created_at` / `updated_at`

```mermaid
erDiagram
  USER ||--o| USER_PROFILE : has
  USER ||--o{ CONTACT_VERIFICATION : verifies
  USER ||--o{ PLATFORM_ROLE_ASSIGNMENT : holds
  USER ||--o{ ORGANISATION_MEMBERSHIP : joins
  ORGANISATION ||--o{ ORGANISATION_MEMBERSHIP : has
  ORGANISATION_MEMBERSHIP ||--o{ MEMBERSHIP_ROLE : receives
  ORGANISATION_MEMBERSHIP ||--o{ PERMISSION_GRANT : scoped_by

  ORGANISATION ||--o{ PROPERTY : owns_or_manages
  PROPERTY ||--o{ PROPERTY_PARTY : involves
  PROPERTY ||--o{ PROPERTY_MANAGEMENT_GRANT : delegates
  PROPERTY ||--o{ UNIT : contains
  UNIT ||--o{ LISTING : advertised_via
  LISTING ||--o{ LISTING_MEDIA : displays
  LISTING ||--o{ LISTING_STATUS_EVENT : tracks
  USER ||--o{ SAVED_LISTING : saves
  LISTING ||--o{ SAVED_LISTING : saved_by

  LISTING ||--o{ ENQUIRY : receives
  ENQUIRY ||--o{ ENQUIRY_MESSAGE : contains
  LISTING ||--o{ VIEWING : schedules
  LISTING ||--o{ APPLICATION : receives
  APPLICATION ||--o{ APPLICATION_DOCUMENT : attaches

  UNIT ||--o{ TENANCY : rented_under
  APPLICATION ||--o| TENANCY : creates
  TENANCY ||--o{ TENANCY_PARTY : includes
  TENANCY ||--o{ TENANCY_OCCUPANT : houses
  TENANCY ||--o{ AGREEMENT : documented_by
  TENANCY ||--o{ INSPECTION : inspected_by
  INSPECTION ||--o{ INSPECTION_ITEM : checks

  TENANCY ||--o{ RENT_CHARGE : generates
  TENANCY ||--o{ PAYMENT_ATTEMPT : initiates
  TENANCY ||--o{ PAYMENT : receives
  PAYMENT ||--o| RECEIPT : issues
  PAYMENT ||--o{ FINANCIAL_EVENT : records
  FINANCIAL_EVENT ||--o{ FINANCIAL_ALLOCATION : allocates
  RENT_CHARGE ||--o{ FINANCIAL_ALLOCATION : settles
  TENANCY ||--o{ DEPOSIT_RECORD : holds
  PROPERTY ||--o{ EXPENSE : incurs

  PROPERTY ||--o{ MAINTENANCE_REQUEST : logs
  MAINTENANCE_REQUEST ||--o{ MAINTENANCE_ASSIGNMENT : assigns
  MAINTENANCE_REQUEST ||--o{ MAINTENANCE_UPDATE : updates
  LISTING ||--o{ LISTING_REPORT : reported_in
  LISTING_REPORT ||--o{ MODERATION_CASE : opens
  MODERATION_CASE ||--o{ MODERATION_ACTION : records
```


---

<!-- Source: API_SPECIFICATION.md -->

# Tuula API Specification

**Status:** API contract conventions; endpoint inventory is an implementation plan  
**Base path:** `/api/v1/`  
**Transport:** HTTPS + JSON REST  
**Source of truth:** Django REST Framework and generated OpenAPI schema

## 1. API principles

- The API is the only supported application boundary for website, Android, iOS and Windows clients.
- Clients never connect directly to PostgreSQL or use privileged storage credentials.
- All protected endpoints authenticate the caller and authorise the specific action on the specific resource.
- Use UUIDs for externally visible resource identifiers, but remember that unguessable IDs do not replace authorisation.
- Use explicit serializers and writable-field allowlists. Never mass-assign arbitrary client fields.
- Keep business rules in backend services/domain operations, not in UI code or serializers alone.
- Publish and version an OpenAPI document; breaking contract changes require a versioning/deprecation plan.

## 2. Authentication and sessions

The same Django user identity serves every client.

- Website: prefer secure, HttpOnly, SameSite cookies through a server-side session/BFF approach where practical; protect state-changing requests against CSRF.
- Native clients: short-lived access credentials and refresh credentials stored only in Android Keystore/iOS Keychain-backed secure storage.
- Rotate refresh credentials and support revocation on logout, password reset, account compromise and administrator action.
- Contact verification is separate from authentication and does not prove property ownership or legal authority.
- Add MFA for platform administrators and consider it for professional accounts.
- Rate-limit login, verification, password reset and invitation endpoints.
- Do not put access or refresh tokens in URLs, analytics, crash reports or application logs.

The final authentication library and exact cookie/JWT implementation are a pre-implementation decision; avoid running two independent user directories (for example, Django users plus a separate Supabase Auth identity) without a deliberate federation design.

## 3. API conventions

### Request and response
- JSON request bodies and JSON responses, except explicitly documented uploads/downloads.
- ISO 8601 timestamps in UTC.
- Explicit currency code and integer amount for money.
- Stable machine-readable status and error codes.
- Do not expose internal stack traces, database errors or private model fields.

### Pagination and filtering
- Paginate every collection endpoint.
- Enforce a maximum page size.
- Allowlist sortable and filterable fields.
- Bound search length and complexity; rate-limit expensive searches.
- Use cursor pagination for high-volume activity feeds if required.

### Error envelope

```json
{
  "error": {
    "code": "permission_denied",
    "message": "You do not have permission to perform this action.",
    "details": {},
    "request_id": "correlation-id"
  }
}
```

Validation errors may include field-level details. Never reveal whether a private record exists when doing so would leak information; use a consistent not-found/forbidden policy appropriate to the endpoint.

## 4. Initial endpoint groups

| Group | Example endpoints | Access |
|---|---|---|
| Identity | POST /auth/register, POST /auth/login, POST /auth/logout, GET /me | Public/authenticated |
| Organisations | GET/POST /organisations, GET/PATCH /organisations/{id} | Member-scoped |
| Memberships | POST /organisations/{id}/invitations, GET /organisations/{id}/members | Owner/admin scoped |
| Properties | GET/POST /properties, GET/PATCH /properties/{id} | Public read only where published; scoped writes |
| Units | GET/POST /properties/{id}/units, PATCH /units/{id} | Property scoped |
| Listings | GET /listings, POST /listings, PATCH /listings/{id}, POST /listings/{id}/publish | Public read for published; advertiser/moderator writes |
| Saved listings | GET/POST/DELETE /me/saved-listings | Owner only |
| Enquiries | POST /listings/{id}/enquiries, GET /enquiries/{id} | Tenant and authorised advertiser |
| Viewings | POST /enquiries/{id}/viewings, PATCH /viewings/{id} | Participants and authorised manager |
| Applications | POST /listings/{id}/applications, GET /applications/{id} | Applicant and authorised reviewer |
| Tenancies | POST /applications/{id}/accept, GET /tenancies/{id} | Authorised parties |
| Finance | GET /tenancies/{id}/charges, POST /tenancies/{id}/payments/manual | Explicit finance permissions |
| Maintenance | POST /tenancies/{id}/maintenance, PATCH /maintenance/{id} | Tenant and assigned staff |
| Reports | POST /listings/{id}/reports, GET /admin/reports | Reporter; moderator-only queue |
| Health | GET /health/live, GET /health/ready | Operational |

This is a logical endpoint inventory, not a guarantee that all endpoints ship in Stage 1. Public listing search is the first public API; finance and tenancy routes arrive in later stages.

## 5. Authorisation contract

For every endpoint, define:
- required authentication state;
- allowed role/permission;
- organisation/property scope;
- resource ownership or participation rule;
- permitted fields for the operation;
- allowed state transitions;
- audit requirements.

Example: `PATCH /properties/{id}` must load the property through a queryset scoped to the actor's current permitted organisation/property relationships, then check the requested action. Checking only that the user is logged in or that the ID is a UUID is insufficient.

Test horizontal access (one landlord accessing another landlord's property), vertical access (ordinary user invoking moderator functions), property-scope access (agent assigned to one property accessing another) and field-level access (changing ownership, verification or financial status through mass assignment).

## 6. State transitions

- Listing publication, suspension and unpublishing are explicit commands, not arbitrary status edits.
- Application acceptance/decline records actor, reason and timestamp.
- Tenancy activation checks unit availability and approved terms transactionally.
- Payment confirmation is not a generic client-editable status. It requires a trusted manual workflow or verified provider event.
- Moderation actions and appeals are separately auditable.
- Invalid transitions return a stable conflict/validation error.

## 7. Idempotency and concurrency

Use idempotency keys for retryable create/command operations where duplicate effects would be harmful. Scope the key to actor and operation, persist the request/result association, and reject reuse with a different payload.

For provider webhooks:
1. Verify provider authenticity/signature.
2. Persist provider event ID under a unique constraint.
3. Return success for already-processed duplicate events.
4. Process state changes inside a transaction.
5. Reconcile uncertain outcomes using provider status APIs.
6. Record failures for retry and manual review.

Use database transactions and row-level locking or equivalent concurrency control for tenancy activation, payment allocation and other contested state changes.

## 8. Upload and download API

- Upload to a controlled endpoint or issue a short-lived signed upload URL after authorisation.
- Enforce size, extension allowlist, content-type sniffing and malware scanning where available.
- Generate storage object keys server-side.
- Private downloads require fresh authorisation and short-lived signed URLs.
- Never serve identity documents or tenancy agreements from a public bucket.
- Do not trust user-supplied remote image URLs without SSRF-safe validation and controlled fetching.

## 9. API documentation and testing

- Generate OpenAPI from implemented serializers/views.
- Keep examples free of real personal data.
- Add contract tests for response shape and permission outcomes.
- Add API tests for pagination, filters, validation, idempotency, concurrency and rate limits.
- Maintain an endpoint inventory and remove/deprecate old routes deliberately.
- Document webhook contracts and provider sandbox/production differences.

## 10. Security references

- OWASP API Security Top 10: https://owasp.org/www-project-api-security/
- Broken Object Level Authorization: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/


---

<!-- Source: ROLE_PERMISSION_MATRIX.md -->

# Tuula Role and Permission Matrix

**Stage:** 1 — Requirements and Product Specification  
**Authorisation Model:** Deny-by-default. Decision = `actor + action + resource + organisation/property scope + resource state`.  
**Important:** A user holds one `User` identity (`ADR-001`) and gains permissions via `OrganisationMembership` + `MembershipRole` + `PermissionGrant` / `PropertyManagementGrant`, `TenancyParty`, or `PlatformRoleAssignment`.

---

## 1. Role Definitions

1. **Guest (Unauthenticated):** Public visitor browsing published listings.
2. **Tenant:** Authenticated user with an active/past `TenancyParty` or submitting enquiries/viewings/applications.
3. **Individual Landlord / Org Owner:** Property owner or organisation owner with full control over their own organisation and properties.
4. **Property Manager:** Organisation member with delegated management permissions over assigned properties.
5. **Rental Agent:** Organisation member or representative with delegated advertising/viewing/enquiry permissions over assigned properties.
6. **Caretaker / Staff:** Organisation member with operational/maintenance/inspection permissions on assigned properties; no automatic financial or identity-document access.
7. **Service Provider:** External/assigned contractor viewing only assigned maintenance work orders.
8. **Trust & Safety Moderator:** Platform-level role (`PlatformRoleAssignment`) for reviewing reports, verification evidence, and listing moderation.
9. **Platform Administrator:** Platform-level role (`PlatformRoleAssignment`, MFA-required) for system administration, account restrictions, and moderator oversight.

---

## 2. Permission Matrix

Legend: `R` = Read, `C` = Create, `U` = Update, `D` = Delete/Archive, `S` = Scoped to assigned org/property/tenancy, `P` = Public published only, `—` = Denied.

| Resource / Action | Guest | Tenant | Landlord / Org Owner | Property Manager | Rental Agent | Caretaker | Service Provider | T&S Moderator | Platform Admin |
|---|---|---|---|---|---|---|---|---|---|
| **Public Listings Search** | R (P) | R (P) | R (P) | R (P) | R (P) | R (P) | R (P) | R (All) | R (All) |
| **Saved Listings** | — | CRUD (Own) | CRUD (Own) | CRUD (Own) | CRUD (Own) | CRUD (Own) | CRUD (Own) | — | — |
| **Own Profile & Sessions** | — | RU | RU | RU | RU | RU | RU | RU | RU |
| **Organisations & Members** | — | — | CRUD (Own Org) | R (S) | R (S) | R (S) | — | R (Audit) | RU |
| **Properties & Units** | — | — | CRUD (S) | CRU (S) | R (S) | R (S) | — | R | R |
| **Property Authority Grants** | — | — | CRUD (Own) | R (S) | R (S) | — | — | R | RU |
| **Listings (Draft/Publish/Pause)** | — | — | CRUD (S) | CRU (S) | CRU (S, if granted) | — | — | R / Suspend / Restore | R / Suspend |
| **Enquiries** | — | CR (Own) | RU (S) | RU (S) | RU (S) | — | — | R (If reported) | R (Audit) |
| **Viewing Requests** | — | CRU (Own) | RU (S) | RU (S) | RU (S) | R/Confirm (S) | — | — | — |
| **Rental Applications** | — | CRU (Own) | R / Decide (S) | R / Decide (S) | R (If granted) | — | — | — | — |
| **Private Application Docs** | — | CR (Own) | R (S, scoped) | R (S, scoped) | — (unless granted) | — | — | — | — |
| **Tenancies & Occupants** | — | R (Own) | CRUD (S) | CRU (S) | — | R (Occupancy S) | — | — | R (Disputes) |
| **Agreements (Private Docs)** | — | R (Own) | CR (S) | CR (S) | — | — | — | — | — |
| **Rent Charges & Schedules** | — | R (Own) | CR (S) | CR (S) | — | — | — | — | — |
| **Payments & Allocations** | — | R (Own) | C / Reverse (S) | C (S, if granted) | — | — (unless granted) | — | — | R (Audit) |
| **Receipts** | — | R (Own) | CR (S) | CR (S) | — | — | — | — | R (Audit) |
| **Property Expenses** | — | — | CRUD (S) | CRU (S) | — | C (S, if granted) | — | — | — |
| **Maintenance Requests** | — | CR (Own) | RU / Assign (S) | RU / Assign (S) | — | CRU (S) | RU (Assigned only) | — | — |
| **Inspections** | — | R / Sign (Own) | CRU (S) | CRU (S) | — | CRU (S) | — | — | — |
| **Listing Reports (Submit)** | C (Rate-limited) | C | C | C | C | C | C | C | C |
| **Moderation Queue & Evidence** | — | — | — (Response only) | — | — | — | — | CRU | CRU |
| **Verification Records** | — | — | Submit Docs | Submit Docs | Submit Docs | — | — | CRU (Verify) | CRU |
| **Audit Logs** | — | — | R (Own Org S) | — | — | — | — | R (Moderation) | R (All) |

---

## 3. Mandatory Isolation Rules

1. **Zero Cross-Organisation Leakage:** Membership in Organisation A never grants read or write access to Organisation B's properties, tenancies, enquiries, or financial records.
2. **Property-Level Restriction:** Even within Organisation A, a `PropertyManagementGrant` or `PermissionGrant` restricts an agent or caretaker to explicitly assigned properties.
3. **Immutable Financial History:** No role (including Platform Admin) may `DELETE` or overwrite confirmed `Payment`, `FinancialEvent`, or `AuditEvent` rows via the API.
4. **Reporter Confidentiality:** `ListingReport.reporter` is never exposed to the reported advertiser or public endpoints.
5. **No Self-Verification / Self-Moderation:** Users cannot verify their own identity/authority records or close moderation cases against their own listings.


---

<!-- Source: SECURITY_ARCHITECTURE.md -->

# Tuula Security and Privacy Architecture

**Status:** Security baseline for implementation; not a penetration-test report or compliance certification  
**Risk profile:** Personal information, property addresses, rental agreements, payment and dispute records

## 1. Security objectives

- Prevent one user, landlord, organisation or agent from accessing another party's private information.
- Protect accounts, sessions, identity evidence, agreements and financial records.
- Prevent unauthorised listing changes, fake-property abuse and moderation manipulation.
- Preserve evidence and auditability for sensitive actions.
- Minimise collection and retention of personal data.
- Ensure external payment and messaging integrations cannot silently alter trusted records.

## 2. Threat model

| Asset | Example threat | Required control |
|---|---|---|
| User accounts | Credential stuffing, account takeover | Rate limits, secure password hashing, MFA for privileged users, session revocation |
| Property and tenancy data | Cross-landlord access | Server-side object and organisation scoped authorisation |
| Identity documents | Public or over-broad file access | Private storage, signed short-lived access, least privilege |
| Listings | Fake, copied or unauthorised adverts | Reporting, verification provenance, moderation and audit |
| Financial records | Forged payment status or altered history | Trusted confirmation, append-only events, idempotency and reconciliation |
| Admin tools | Privilege escalation | Separate platform permissions, MFA, audit and restricted admin access |
| Integrations | Spoofed callbacks or malicious provider data | Signature validation, allowlists, schema validation, idempotent processing |
| Availability | SMS/email/search abuse | Rate limits, quotas, bounded queries and abuse monitoring |

## 3. Authentication

- Use Django's established password hashing and account mechanisms.
- Enforce reasonable password policy and breached-password checks when available.
- Verify contact channels without treating contact verification as proof of identity, ownership or legal authority.
- Use secure, HttpOnly, SameSite cookies for browser sessions where the web architecture supports them; use CSRF protection.
- Store native-app refresh credentials in platform secure storage.
- Rotate/revoke sessions and refresh credentials.
- Require MFA for platform administrators; add it to sensitive professional roles as the product matures.
- Avoid logging credentials, tokens, verification codes or reset links.

## 4. Authorisation and tenant isolation

Use deny-by-default permission checks based on actor + action + resource + scope.

- Organisation membership does not automatically grant access to every property in the ecosystem.
- Property grants are explicit, scoped and revocable.
- Agents can only manage listings and enquiries within their authorised scope.
- Caretakers receive operational permissions, not automatic financial or identity-document access.
- Tenants can access their own applications, tenancy records and maintenance requests, plus explicitly shared documents.
- Moderators can access only the cases and data required for their duties.
- Platform super-admin operations are separately protected and audited.

Every endpoint and background job must enforce the same rules. Test ID substitution, nested-resource access, bulk exports, search filters, file URLs and websocket/event channels if introduced.

PostgreSQL Row-Level Security can add defence in depth, but it is not automatically effective when the application connects as the table owner or a role with BYPASSRLS. If adopted, use a restricted runtime role, carefully set/reset tenant context within transactions, and test policies. Django queryset/service-level checks remain mandatory.

## 5. Data classification

| Classification | Examples | Handling |
|---|---|---|
| Public | Published listing details and approved public photos | Public read; moderation and cache controls |
| Internal | Operational metrics, non-sensitive status events | Authenticated staff access |
| Confidential | Contact details, enquiries, application details, rent records | Resource-scoped access; encrypted transport; limited logs |
| Restricted | Identity documents, agreements, dispute evidence, authentication secrets | Private storage, narrow purpose-based access, short-lived downloads, access audit |

Do not collect national ID scans, references or sensitive application data unless a defined product/legal need exists. Record the purpose and retention period.

## 6. File security

- Separate public listing media from private documents.
- Generate storage keys server-side; do not use original filenames as object keys.
- Check actual file content, allowed formats, size and image dimensions.
- Reject executable or unexpected content.
- Scan uploads where an appropriate scanner is available.
- Strip unnecessary image metadata such as GPS EXIF before public display.
- Keep private buckets private; use short-lived signed URLs or an authenticated proxy.
- Audit downloads of restricted documents.
- Define retention and deletion for rejected applications and reports.

## 7. Financial and payment security

- MVP records manually verified payments; it does not hold customer funds.
- A user cannot mark a payment as provider-confirmed by changing a client field.
- Provider callbacks are verified and de-duplicated.
- Financial events are append-only; corrections are linked reversal/adjustment events.
- Payment allocations and rent charges are transactionally consistent.
- Reconcile provider transaction status and settlement records.
- Do not store card PAN/CVV or mobile-money PINs.
- Separate Tuula's ordinary receipt from an official fiscal/EFRIS receipt unless authorised integration is actually delivered.
- Keep payment provider secrets in server-side environment/secret management only.

## 8. API and application protections

- HTTPS only; secure cookies and correct proxy/TLS settings.
- CORS allowlist; CSRF protection for cookie-authenticated browser requests.
- Input validation and explicit writable-field allowlists.
- Output serializers expose only fields needed by that caller.
- Rate-limit login, OTP, password reset, listing creation, report submission, search and expensive exports.
- Bound pagination, file size, search complexity and third-party calls.
- Protect against SQL injection through ORM/parameterised queries; review raw SQL.
- Prevent SSRF if any remote URL fetching is introduced.
- Keep dependencies updated and scan for known vulnerabilities.
- Use security headers and a restrictive Content Security Policy where applicable.
- Separate development/staging/production credentials and data.

## 9. Audit, logging and monitoring

Audit at minimum:
- role/membership/permission changes;
- property ownership or authority changes;
- listing publication, suspension and verification decisions;
- application decisions and tenancy activation/termination;
- payment creation, confirmation, allocation, reversal and refund;
- document access where restricted;
- moderation decisions, appeals and administrator actions.

Audit records should include actor, action, resource, timestamp, request/correlation ID and redacted context. Do not place full identity numbers, tokens, private document contents or payment secrets in logs. Restrict audit-log modification and define retention.

## 10. Privacy lifecycle

Before pilot:
- publish a clear privacy notice and terms;
- identify controller/processor responsibilities and applicable Ugandan obligations;
- document purposes and lawful basis/consent where applicable;
- provide access/correction channels;
- define retention and deletion/anonymisation schedules;
- implement breach detection, escalation and response;
- assess vendor locations, subprocessors and cross-border data handling;
- confirm applicable registration and compliance requirements with qualified local advice.

## 11. Security testing gates

Must pass before pilot:
1. Cross-organisation access tests for every private resource family.
2. Role escalation tests for moderator and platform-admin actions.
3. Mass-assignment and sensitive-field tests.
4. Private file access and expired signed URL tests.
5. Authentication, session revocation and rate-limit tests.
6. Duplicate webhook and payment replay tests.
7. Listing moderation and report evidence access tests.
8. Backup restoration and incident-response rehearsal.
9. Django `check --deploy` against production settings.
10. Dependency and secret scanning.

## 12. Reference standards

- OWASP API Security Top 10: https://owasp.org/www-project-api-security/
- OWASP API1 Broken Object Level Authorization: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/
- PostgreSQL Row Security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Uganda Personal Data Protection Office: https://pdpo.go.ug/

This document is an engineering baseline. It does not certify legal compliance or replace a professional security assessment.


---

<!-- Source: SECURITY_FINDINGS.md -->

# Tuula Security Findings

**Last updated:** 2026-12-18 (Trial Data, Cybersecurity Audit & Hardening Pass)

| Finding ID | Severity | Component | Description | Evidence / Retest | Status |
|---|---|---|---|---|---|
| `SEC-001` | High | `web/` (`postcss` via `next@15.5.31`) | `npm audit --omit=dev` reported 2 advisories in `postcss <= 8.5.22`. | Upgraded to `next@16.5.2`; re-ran `npm audit --omit=dev` (`0 vulnerabilities`). | **Resolved** |
| `SEC-002` | Info | `backend/` (`drf_spectacular.W001`) | 2 schema enum naming notices (`UnitTypeEnum`, `Channel17fEnum`); 0 Django `security.W*` warnings. | Verified via `DJANGO_ENV=production manage.py check --deploy`. | **Accepted (Non-Security)** |
| `SEC-003` | High | `backend/` (`organisations/services.py`, `properties`, `enquiries`, `tenancies`, `finance`) | **Vertical Privilege Escalation:** `user_can_access_property` only checked grant/membership existence, allowing scoped `agent`/`caretaker` users to record/reverse payments, decide applications, activate tenancies, or create/edit properties. | Added `user_has_property_permission()` with `ROLE_DEFAULT_PERMISSIONS` + explicit grant checks; verified via `test_pentest_loopholes.py` (`403` enforced). | **Resolved** |
| `SEC-004` | Medium | `backend/apps/finance/services.py` | **Stale Charge Status on Reversal:** `reverse_payment()` created a negative `FinancialEvent` but left allocated `RentCharge.status` as `paid`. | Re-evaluates affected `RentCharge` statuses on reversal; verified via `test_payment_reversal_reopens_rent_charge_status`. | **Resolved** |
| `SEC-005` | Medium | `backend/apps/enquiries/views.py`, `tenancies/views.py` | **State-Machine & Input Fuzzing:** Terminal `Viewing`/`Application` states could be re-transitioned; non-integer `rent_amount`/`due_day` caused unhandled `ValueError` (`500`). | Added terminal state guards (`409`) and integer/range validation (`400`); verified in `test_pentest_loopholes.py`. | **Resolved** |
| `SEC-006` | Medium | `backend/tuula_config/settings.py`, `properties/views.py` | `DEBUG` defaulted to `True` even when `DJANGO_ENV` was non-local; `AdvertiserPublicProfileView` returned `200` for suspended users. | `DEBUG` now defaults to `False` when `DJANGO_ENV != "local"`; suspended profiles return `404`. | **Resolved** |
| `SEC-007` | Medium | `web/src/lib/api.ts`, `web/src/app/api/` | Web client stored JWT access/refresh tokens in `localStorage`. | Implemented Next.js HttpOnly `SameSite=Lax` BFF cookies (`/api/auth/*` + `/api/proxy/[...path]`) with automatic refresh; zero `localStorage` tokens; verified via `tsc --noEmit && next build`. | **Resolved** |
| `SEC-008` | Medium | `backend/apps/accounts/` | `TokenRefreshView` uses default `simplejwt` check (`is_active`) rather than also checking `user.status == "active"`; password reset endpoints missing. | Implemented `TuulaTokenRefreshView`, `PasswordResetRequestView`, and `PasswordResetConfirmView` (revokes all outstanding tokens); verified in `test_stage20_hardening_and_appeals.py`. | **Resolved** |
| `SEC-009` | Medium | `web/src/app/api/proxy/[...path]/route.ts` | Next.js BFF proxy lacked explicit path traversal/encoded separator rejection and same-origin `Origin` CSRF checks on mutating requests. | Added segment sanitization (`400`) and same-origin `Origin` validation (`403`); tracked in GitHub Issue `#22`. | **Resolved** |
| `SEC-010` | High | `backend/tuula_config/settings.py` | `SECRET_KEY` fell back to a hardcoded dev string when `DJANGO_ENV` was `staging` or `production`. | Raises `ImproperlyConfigured` if missing or equals dev fallback in staging/production; verified in `test_sec010_rejects_missing_or_fallback_secret_key` (Issue `#23`). | **Resolved** |
| `SEC-011` | Medium | `backend/apps/tenancies/views.py`, `enquiries/views.py` | Private download views used `str(file_path).startswith(str(root_path))` (sibling-prefix bypass risk). | Replaced with `Path.is_relative_to(root_path)`; verified in `test_sec011_is_relative_to_blocks_sibling_prefix_traversal` (Issue `#24`). | **Resolved** |
| `SEC-012` | Medium | `backend/apps/operations/ops_views.py` | `MaintenanceUpdateStatusView` lacked `maintenance.manage` permission check and silently returned `200 OK` on invalid statuses. | Enforced `user_has_property_permission(..., "maintenance.manage")` (`403`) and `ValidationError` (`400`); verified in `test_sec012_bug01_bug03_bug04_rbac_mine_and_direct_tenancy` (Issue `#24`). | **Resolved** |


---

<!-- Source: DEPLOYMENT_ARCHITECTURE.md -->

# Tuula Deployment Architecture

**Status:** Proposed hosting plan; provider compatibility and account limits must be rechecked at deployment time  
**Primary objective:** Start with a low-cost development/demo deployment while keeping migration straightforward  
**Important:** Free-tier infrastructure is not the production reliability target.

## 1. Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Daily development and automated tests | Synthetic fixtures |
| Development | Shared integration testing | Synthetic/test data only |
| Staging | Release candidate and end-to-end testing | Synthetic or carefully anonymised data |
| Production | Real pilot users | Real data, restricted access and backup policy |

Each environment has separate database, storage bucket, credentials, secrets and allowed origins. Never use production credentials locally or copy real tenant documents into development.

## 2. Recommended initial provider layout

| Component | Initial option | Notes |
|---|---|---|
| Website | Cloudflare Workers for Next.js after adapter validation; static Pages only for a deliberately static build | Cloudflare's current Next.js guide recommends vinext for new Workers projects, but it is beta. Run compatibility checks and test required SSR, routing, caching and image features before committing. |
| Django API | Render Free for prototype/demo only | Sleeps after 15 minutes idle; wake-up can take about a minute; local filesystem is ephemeral. |
| PostgreSQL | Supabase Free for development/demo | 500 MB database, 1 GB storage, 5 GB egress and pause after one week inactivity; free plan has no automatic backups. |
| File storage | Supabase Storage initially, with separate public and private buckets | Keep private documents private; use signed URLs and metadata records. |
| Source control | GitHub | Pull requests, protected main branch and CI checks. |
| Local services | Docker Compose + local PostgreSQL | Reproducible development; Redis/worker can be added when needed. |

Official plan details change. Verify limits and terms before each deployment. Free plans may be unsuitable for commercial production or real sensitive data.

## 3. Important hosting corrections

### Render
Render Free web services spin down after 15 minutes without inbound traffic and take about a minute to wake. Their filesystem is ephemeral. Free Render PostgreSQL expires after 30 days. Therefore:
- Do not store uploads on the API filesystem.
- Do not use Render Free Postgres as Tuula's durable database.
- Do not promise instant availability or production uptime on the free API service.

### Supabase
Supabase Free projects pause after one week of inactivity and include no automatic backups. Therefore:
- Use it for development/demo data initially.
- Export database backups before significant schema/data changes.
- Test restoration.
- Do not use it as the only copy of critical pilot records.
- Upgrade or move to a managed database with suitable backup/restore guarantees before relying on real customer data.

### Cloudflare
Cloudflare's Next.js-on-Workers guidance currently recommends vinext for new applications and identifies it as beta. Validate compatibility before deployment. If the initial website is static-only, Pages can host static assets, but a property marketplace may need server rendering and dynamic route handling. Do not assume a static export provides full Next.js server features.

## 4. Application deployment

### Django API
- Build from a pinned Python dependency lock/requirements file.
- Run migrations as a controlled release step, not concurrently in every web worker.
- Use a production WSGI/ASGI server, never Django `runserver`.
- Set `DEBUG=False`, `ALLOWED_HOSTS`, secure proxy/HTTPS settings, allowed CORS origins and secure secret values.
- Add liveness and readiness endpoints.
- Send logs to provider logs with request IDs and redaction.
- Set database connection limits/pooling appropriate to the selected provider.

### Website
- Build and deploy from the GitHub repository.
- Configure API base URL per environment.
- Never include server secrets in `NEXT_PUBLIC_*` variables.
- Configure caching so private responses and authenticated pages are not shared.
- Test listing SEO, metadata, image delivery, redirects and authentication callbacks on the actual Workers runtime.

### Flutter apps
- Build Android and Windows locally/CI using Flutter SDK.
- iOS release signing/build requires macOS and Xcode access or a suitable cloud build service.
- Store signing keys and certificates in protected CI secrets.
- Mobile builds target the same environment-specific API.

## 5. Local development

Use Docker Compose for PostgreSQL and the Django API dependencies. A local object-storage adapter or emulator should make uploads testable without using production buckets.

Suggested local services:
- `web`: Next.js development server.
- `api`: Django development server.
- `db`: PostgreSQL.
- `storage`: local object-storage emulator or development filesystem adapter.
- `redis` and `worker`: optional profile, added when background jobs are implemented.

The local setup must start with one documented command and include migrations plus synthetic seed data.

## 6. Secrets and configuration

- Commit `.env.example` with variable names and safe placeholders only.
- Ignore all actual `.env` files.
- Store secrets in the hosting provider's secret/environment manager.
- Rotate any secret that has ever been committed or shared.
- Keep separate secrets for local, development, staging and production.
- Do not place database credentials, Django secret key, storage service-role key or payment-provider secret in browser/mobile bundles.

Expected configuration categories:
- Django secret key and environment mode.
- Database connection URL and SSL options.
- Allowed hosts, CORS and CSRF origins.
- Storage endpoint, bucket names and server-side credentials.
- Email/SMS provider configuration.
- Payment provider credentials only when integrations are approved.
- Logging and monitoring DSNs.

## 7. CI/CD release pipeline

1. Pull request opened.
2. Formatting, linting, type checks and unit tests.
3. Django checks and migration consistency check.
4. API permission and integration tests.
5. Frontend build and tests.
6. Dependency and secret scanning.
7. Deploy to development/staging after merge.
8. Run smoke tests and migration checks.
9. Promote to production only after approval, backup and rollback review.

Never automatically run destructive data migrations as an unreviewed side effect of a frontend deployment.

## 8. Backup and recovery

Before any real pilot:
- select a database plan with a documented backup and recovery capability;
- schedule encrypted logical backups independent of the database provider where feasible;
- back up object storage or enable versioning/replication as appropriate;
- define retention, access control and encryption;
- test restoring both database and files;
- document recovery point objective (RPO) and recovery time objective (RTO);
- maintain a rollback procedure for application releases and a forward-fix plan for schema migrations.

A backup that has never been restored is only a comforting file.

## 9. Scaling and migration path

When usage or reliability requires it:
1. Move the Django API to an always-on paid container/service.
2. Move PostgreSQL to a managed plan with automated backups, point-in-time recovery where needed, monitoring and adequate connection limits.
3. Move file storage to a durable object-storage plan with lifecycle and backup controls.
4. Add a managed Redis/queue service and dedicated worker for reminders, notifications and reconciliation.
5. Add error monitoring, uptime monitoring, centralised logs and alerting.
6. Add read replicas, search infrastructure or service separation only after measuring bottlenecks.

Keep standard PostgreSQL and S3-compatible storage interfaces to avoid unnecessary provider lock-in.

## 10. Pre-deployment checklist

- [ ] Separate environment resources and credentials.
- [ ] No secrets in Git history or client bundles.
- [ ] Django `check --deploy` passes.
- [ ] HTTPS, CORS, CSRF, allowed hosts and secure cookies configured.
- [ ] Migrations reviewed and applied once.
- [ ] Health/readiness checks pass.
- [ ] Database and storage access tested.
- [ ] Private files cannot be accessed anonymously.
- [ ] Backups and restore test documented.
- [ ] Logs redact secrets and personal data.
- [ ] Free-tier sleep, quota, pause and expiry limitations are disclosed.
- [ ] Smoke tests cover registration, listing publication and public discovery.

## 11. Official provider references

- Render free services: https://render.com/docs/free
- Supabase pricing and limits: https://supabase.com/pricing
- Cloudflare Next.js on Workers: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/


---

<!-- Source: OPERATIONS_RUNBOOK.md -->

# Tuula Production & Pilot Operations Runbook (Stage 20)

## 1. Pilot Monitoring Checklist
Monitor daily during Kampala pilot:
- **Availability:** `GET /api/v1/health/live/` and `GET /api/v1/health/ready/` (PostgreSQL connectivity).
- **Auth & Security:** 401/403 spikes, `429` rate-limit triggers on `/auth/login/`, `/auth/register/`, and `/reports/`.
- **Trust & Safety:** Open `ListingReport` queue (`/api/v1/admin/reports/`) and appeal SLA.
- **Financial Integrity:** Manual payment idempotency errors, reversal audit events, and ordinary receipt sequence.
- **Database Health:** Neon PostgreSQL connection count, storage quota, and snapshot schedule.

## 2. Incident Management Workflow
All production incidents must be recorded in **GitHub Issues** with label `production-incident` and never silently patched:
- **SEV-1 (Critical):** Auth bypass, cross-tenant data exposure, financial corruption, or full outage. Immediate mitigation/rollback within 1 hour.
- **SEV-2 (High):** Core workflow broken (login, listing search, payment recording). Fix within 4 hours.
- **SEV-3 (Medium/Low):** Non-blocking UI or minor validation defect. Scheduled in next sprint.

## 3. Backup, Restore & Rollback
- **Database:** Create a Neon snapshot before every schema migration (`create_snapshot` or Neon Console). Roll back by restoring from snapshot or creating a recovery branch.
- **Application:** Roll back API/Web container to the previous tagged release image; never force-reverse destructive migrations without a tested forward-fix.


---

<!-- Source: TESTING_STRATEGY.md -->

# Tuula Testing Strategy

**Scope:** Backend (Django/DRF), Website (Next.js/TypeScript), Mobile & Desktop (Flutter), Security, and End-to-End integration.

---

## 1. Test Pyramid & Mandatory Suites

1. **Backend Unit & Model Tests (`pytest` / Django `TestCase`):**
   - Foreign-key, unique, and partial-unique constraints (one published listing per unit).
   - Integer UGX monetary calculations, partial allocations, advance credits, reversals, and derived balances.
   - Transactional tenancy overlap prevention (`select_for_update` / exclusion checks).
2. **API Contract & Permission Tests (DRF `APIClient`):**
   - Authentication, refresh token rotation, logout revocation, rate limiting.
   - Horizontal (cross-organisation) and vertical (privilege escalation) IDOR tests on every private endpoint.
   - Mass-assignment protection (cannot set `verified`, `status=confirmed`, or `owner` via client payload).
   - File upload validation (magic bytes, size limits, EXIF stripping, private bucket signed URLs).
3. **Frontend & Client Tests:**
   - Next.js: TypeScript typecheck (`tsc --noEmit`), lint, component/integration tests, Playwright E2E for critical journeys.
   - Flutter: Unit tests (repositories/view models), widget tests, integration tests across Android/Windows/iOS.
4. **Security & Deployment Gates:**
   - `python manage.py check --deploy`
   - Dependency vulnerability scanning (`pip-audit`, `npm audit`) and secret scanning.
   - Non-destructive API security regression tests before every stage gate.


---

<!-- Source: TEST_RESULTS.md -->

# Tuula Test Results

**Last updated:** 2026-12-16 (Stage 03)

| Stage | Suite | Command | Result | Notes |
|---|---|---|---|---|
| 00 | Repository & Environment Audit | `git status`, `gh pr list`, `gh issue list` | Passed | Clean baseline verified |
| 01 | Requirements & Traceability | Manual specification cross-check | Passed | Role matrix, journeys, and ADRs aligned |
| 02 | UI/UX Guidelines | Manual design & state check | Passed | Light/dark tokens, WCAG AA, advertiser identity strip |
| 03 | Database & Data Integrity | `.\.venv\Scripts\pytest.exe` + `makemigrations --check --dry-run` | Passed (`4 passed in 9.97s`) | Phone norm, unique/partial-unique constraints, org/property isolation, tenancy overlap, partial payment + idempotency + reversal |
| 04–06 | API Foundation, Security & Identity | `.\.venv\Scripts\pytest.exe` + `manage.py spectacular --validate` | Passed (`13 passed in 17.61s`) | Health, OpenAPI schema, register/login/logout/refresh, hashed OTPs, org IDOR & vertical privilege checks, EXIF-stripped uploads, mass-assignment & headers |
| 07–09 | Properties, Discovery, Enquiries & T&S | `.\.venv\Scripts\pytest.exe` + `manage.py spectacular --validate` | Passed (`15 passed in 17.95s`) | Property/unit/listing lifecycle, public search + advertiser identity privacy, enquiry isolation, `property-does-not-exist` report, moderator-only queue & suspension |
| 10–15 | Lifecycle, Finance, Ops & Analytics | `.\.venv\Scripts\pytest.exe` | Passed (`16 passed in 19.78s`) | Viewings, private app docs, tenancy overlap/activation, versioned agreements, partial UGX payments + receipts + reversals, maintenance, expenses, scoped analytics |
| 16 (Web) | Next.js TypeScript Website | `npm.cmd run typecheck` & `npm.cmd run build` | Passed | 0 TypeScript errors; all 5 App Router routes compiled |
| 16 (Flutter) | Flutter Mobile & Desktop Client | `flutter test` | Passed (`1/1`) | Widget navigation & title test passed (`flutter analyze` had 0 errors, 2 `material.dart` deprecation infos) |
| 17 | Live HTTP Integration | `runserver` + `Invoke-WebRequest` (`/health/live/`, `/listings/`) | Passed (`200 OK`) | Live API returns seeded Kampala listing with advertiser identity strip |
| 18 | Security & Dependency Audit | `pytest`, `check --deploy`, `pip check`, `npm audit --omit=dev` | Passed (`18/18`, `0 vulns`) | SQLi/XSS/rate-limit `429` tests pass; `0` Django security warnings; `next@16.5.2` resolved `SEC-001` |
| 19 (Web) | Next.js 16.5.2 Build | `npm.cmd run typecheck && npm.cmd run build` | Passed | 0 TypeScript errors; all routes compiled after security upgrade |
| Pentest | Loophole & Hardening Regression | `.\.venv\Scripts\pytest.exe` | Passed (`20/20`) | Agent/caretaker vertical escalation blocked (`403`), terminal state guards (`409`), fuzzing (`400`), payment reversal reopens `RentCharge` |
| Phase 2 | Auth, Private Docs, Appeals & Web | `.\.venv\Scripts\pytest.exe` & `npm.cmd run build` | Passed (`22/22` backend, `8/8` web routes) | `SEC-008` closed, password reset revokes tokens, private doc download auth (`403`/`200`), moderation appeal, `/saved` & `/moderation` pages built |
| Phase 3 | BFF Auth (`SEC-007`), Full Web & Flutter | `npm.cmd run typecheck && build`, `flutter test`, `pytest` | Passed (`13/13` web routes, `1/1` Flutter, `22/22` backend) | HttpOnly BFF proxy, full `/workspace` tabs, `/forgot-password`, moderation actions, and all 5 Flutter screens verified |
| Phase 4 | Remaining Backend Domain APIs | `.\.venv\Scripts\pytest.exe` & `spectacular --validate` | Passed (`24/24` backend, `0` OpenAPI errors) | Listing pause/unavailable/freshness, property grants + revocation, agreement download, inspections, tenancy renew/terminate + deposit, active sessions |
| Stage 19 (DB) | Neon PostgreSQL 16 Staging | `manage.py migrate`, `seed_demo`, `create_snapshot`, `run_sql` | Passed (`58` tables, snapshot `snap-square-bread-bhpi89mj`) | All canonical migrations applied to Neon PostgreSQL 16 (`cool-frost-37836692`); seeded Kampala listing & backup snapshot verified |
| UI/UX Overhaul | Full Web, Backend & Flutter | `pytest`, `spectacular --validate`, `tsc --noEmit`, `next build`, `flutter test` | Passed (`24/24` backend, `14/14` web, `1/1` Flutter) | Homepage filters/neighbourhoods/pagination/area-view, lightbox, viewing/application/tenancy/payment/admin UI, safe advertiser profile fallback, proxy cold-start retry |
| Marketplace Redesign | Full Backend, Web & Flutter | `pytest`, `spectacular --validate`, `tsc --noEmit`, `next build`, `flutter test` | Passed (`25/25` backend, `16` web routes, `1/1` Flutter) | Responsive Deep Navy/Electric Blue/Cyan marketplace, swipeable gallery + lightbox, `/business`, `/tenant`, `/admin` workspaces, and admin RBAC endpoint tests |
| Trial Seed & Security Pass | Full Backend, Web & Flutter | `pytest`, `spectacular --validate`, `pip check`, `check --deploy`, `npm audit --omit=dev`, `tsc --noEmit`, `next build`, `flutter test` | Passed (`30/30` backend, `0` vulns, `16` web routes, `1/1` Flutter) | Verified `SEC-009`–`SEC-012`, `BUG-01`–`BUG-04`, direct `POST /tenancies/`, renewed overlap `409`, and idempotent `seed_demo` with bundled images |
