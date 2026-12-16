# Tuula MVP Scope & Phased Release Definition

**Stage:** 1 — Requirements and Product Specification  
**Purpose:** Define every initial release feature with an owner, workflow, acceptance criteria, and testable completion definition, and separate Confirmed, Proposed, Research, Legal, and Deferred items.

---

## 1. Release Classification Summary

### 1.1 Confirmed Decisions (In Scope for Core Ecosystem Build)
- Unified single-account identity (`ADR-001`) with organisation & property-scoped RBAC (`ADR-007`).
- Modular Django + DRF monolith (`/api/v1/`) with PostgreSQL (`ADR-002`, `ADR-003`).
- Next.js + TypeScript website and Flutter (Android, iOS, Windows) sharing the same REST API (`ADR-004`, `ADR-005`).
- Strict separation of `Property`, `Unit`, `Listing`, `Application`, `Tenancy` (`ADR-006`).
- Whole-UGX integer monetary amounts and append-only financial ledger (`ADR-013`).
- Manual payment recording & ordinary Tuula receipts in MVP; no custody of customer funds (`ADR-008`).
- Public property discovery with advertiser identity presentation (name, role, verification scope/timestamp, active listings, public profile link).
- Trust & Safety reporting (including `property-does-not-exist`), moderation queue, listing snapshots, appeals, and audit trail.
- Enquiries, viewing requests, rental applications, tenancy creation (overlap-protected), rent schedules, partial payments, maintenance requests, notifications, and role-scoped dashboards.

### 1.2 Proposed Features (Included in Ecosystem Design, Validated During Implementation/Pilot)
- Periodic listing availability freshness confirmation (`US-011`).
- Move-in / move-out room-by-room inspections (`US-028`).
- Lease renewal & termination workflows (`US-029`).
- Property expense tracking (`US-034`).
- Redis + Celery background worker (introduced only when async reminders/notifications/jobs require it; outbox table used from the start).

### 1.3 Features Requiring Research
- Duplicate-photo perceptual hashing & automated fraud-pattern prioritisation signals (`US-021`).
- Direct MTN Mobile Money & Airtel Money collection/reconciliation APIs (`US-035`).
- PostGIS availability & cost on target PostgreSQL hosting tiers (`DEC-005`).
- Cloudflare Workers Next.js adapter (`vinext` beta) compatibility vs container/Node hosting (`DEC-009`).

### 1.4 Features Requiring Legal Review
- Standard Ugandan tenancy agreement templates & e-signature enforceability under the Landlord and Tenant Act 2022 (`US-027`, `DEC-006`).
- Security deposit cap & advance-rent rules validation under the Landlord and Tenant Act 2022.
- Uganda Data Protection and Privacy Act 2019 (PDPO registration, retention schedules, consent notices).
- URA EFRIS applicability for rental income and fiscal receipt integration (`US-042`).
- Ugandan real estate agent licensing/regulatory rules.

### 1.5 Features Deferred to Later Releases
- AI tenant scoring or automated recommendations (`US-040`).
- Public tenant blacklists or unverified reputation scores (`US-041`).
- Automated URA/EFRIS fiscal receipt generation (`US-042`).
- Automated agent commission payouts / escrow (`US-043`).
- Promoted listings & paid SaaS billing (`US-044`).

---

## 2. Initial Release Feature Ownership & Completion Matrix

| Feature Area | Module Owner | Workflow Ref | Acceptance Criteria | Testable Completion Definition |
|---|---|---|---|---|
| Identity, Auth & Sessions | `accounts` | `UJ-01` | `AC-001`–`AC-004`, `AC-006` | Register, login, logout, refresh rotation, password reset, contact verification, and role-context switch pass API + security tests. |
| Organisations & Permissions | `organisations`, `memberships` | `UJ-01`, `UJ-02` | `AC-005`, `AC-011` | Org creation, member invitations, property grants, and cross-org IDOR denial (`403`/`404`) pass automated tests. |
| Properties, Units & Listings | `properties`, `units`, `listings` | `UJ-02` | `AC-007`–`AC-012` | Multi-unit property CRUD, one-published-listing-per-unit constraint, EXIF-stripped image upload, and state-transition tests pass. |
| Discovery & Enquiries | `search`, `enquiries` | `UJ-03` | `AC-013`–`AC-016` | Unauthenticated paginated/filtered search, advertiser identity panel, saved listings, and scoped enquiry threads pass integration tests. |
| Trust & Safety | `verification`, `trust_safety` | `UJ-04` | `AC-017`–`AC-020` | Report submission (`property-does-not-exist`), snapshot preservation, moderator-only queue, suspension/restore/appeal, and audit logs pass tests. |
| Viewings & Applications | `viewings`, `applications` | `UJ-05` | `AC-021`, `AC-022` | Viewing scheduling/conflict checks, private application doc signed URLs, and approval/rejection audit tests pass. |
| Tenancies & Agreements | `tenancies`, `agreements`, `inspections` | `UJ-06`, `UJ-09` | `AC-023`–`AC-025` | Transactional overlap-free tenancy activation, unit/listing status sync, and versioned agreement storage pass concurrency tests. |
| Rent, Payments & Receipts | `finance`, `payments` | `UJ-07` | `AC-026`–`AC-030` | Integer-UGX charge generation, idempotent manual payment recording, partial allocations, reversals, and ordinary receipt tests pass. |
| Maintenance & Notifications | `maintenance`, `notifications` | `UJ-08` | `AC-031`, `AC-032` | Maintenance lifecycle, caretaker/provider scoping, and preference-aware idempotent notifications pass tests. |
| Dashboards & Audit | `analytics`, `audit` | `UJ-07`–`UJ-09` | `AC-033` | Role-scoped summary metrics match canonical DB sums; zero cross-tenant leakage in automated tests. |
