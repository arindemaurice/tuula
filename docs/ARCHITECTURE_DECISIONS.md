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
