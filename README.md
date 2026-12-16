# Tuula

**Smarter Renting. Better Living.**

Tuula is a property technology platform designed to connect tenants, landlords, property managers, and rental agents. It aims to make property discovery more trustworthy while helping property owners manage tenants, rent, and day-to-day rental operations.

> **Project status:** Discovery and requirements definition  
> **Initial market:** Uganda, beginning with Kampala  
> **Product principle:** Establish a reliable rental workflow before adding automation or advanced features.

## The problem

- Landlords lose income when properties remain vacant and often struggle to track rent, arrears, and tenant communication.
- Tenants waste time on incomplete, misleading, or unavailable listings and lack a clear way to compare suitable homes.
- Agents and property managers need transparent ways to manage listings, applications, viewings, and commissions.
- Rental information is often scattered across messages, paper records, and spreadsheets.

## Product vision

Tuula should support the rental journey from property discovery through application, tenancy, recurring rent management, maintenance, and move-out.

## Core user roles

- **Tenant:** discovers properties, saves and compares listings, requests viewings, applies, tracks tenancy information, and reports maintenance issues.
- **Landlord:** lists properties, reviews applications, manages units and tenancies, tracks rent and expenses, and communicates with tenants.
- **Property manager:** manages assigned properties and units on behalf of landlords, with scoped permissions.
- **Rental agent:** creates or manages authorised listings, coordinates viewings, and tracks agreed commissions.
- **Platform administrator:** verifies platform accounts/listings, handles reports, manages access, and monitors platform activity.

## Initial product workflow

### 1. Account and role setup
1. A person registers and verifies their contact details.
2. They select or are invited into an appropriate role.
3. The platform collects only the profile information needed for that role.
4. Landlords may invite property managers or agents and assign specific properties and permissions.

### 2. Property onboarding
1. A landlord or authorised agent creates a property.
2. They add its location, property type, rent, deposit, availability date, amenities, rules, and media.
3. They identify the individual rentable units where a property contains multiple units.
4. The listing is checked for completeness and may enter a verification/review process.
5. Once approved or published under the platform's rules, it becomes discoverable.

### 3. Tenant discovery and application
1. A tenant searches by location, budget, property type, bedrooms, and other filters.
2. They inspect listing details and compare shortlisted properties.
3. They request a viewing or submit an application.
4. The landlord/manager reviews the application and communicates a decision.
5. If accepted, the parties proceed to agreement and move-in.

### 4. Tenancy setup
1. The landlord/manager creates a tenancy linked to a specific unit and tenant.
2. The parties record rent amount, billing frequency, due date, deposit, start/end dates, and agreed terms.
3. Move-in condition and meter readings can be recorded.
4. The tenancy becomes the source of truth for rent schedules and operational records.

### 5. Rent tracking
1. The system generates rent obligations from the tenancy schedule.
2. The tenant can see upcoming and outstanding amounts.
3. Payments are recorded with date, amount, method, reference, and receipt.
4. Partial payments and overpayments are supported.
5. The system calculates balances and arrears transparently.
6. Reminders and receipts are issued through configured channels.
7. Landlords/managers see collection summaries and overdue accounts.

**Important:** The first release may record and reconcile payments manually. Mobile Money or bank payment integrations should be added only after provider, compliance, and reconciliation requirements are confirmed.

### 6. Maintenance and tenancy close-out
1. A tenant submits a maintenance request with a description and optional photos.
2. The landlord/manager assigns and tracks the work.
3. Updates and costs are recorded against the property or tenancy.
4. At move-out, the parties record inspection results, outstanding balances, and deposit settlement.
5. The unit's availability is updated.

## MVP scope

The first usable release should focus on a complete, dependable rental loop:

1. Authentication and role-based access.
2. Landlord property and unit management.
3. Property listing creation, editing, publishing, and availability status.
4. Tenant search, filters, listing details, and saved properties.
5. Viewing requests and rental applications.
6. Landlord/manager application review and tenant communication records.
7. Tenancy records with rent amount, due date, deposit, and term dates.
8. Rent schedule, manual payment recording, receipts, partial payments, and balances.
9. Basic dashboards for vacancies, active tenancies, upcoming rent, and arrears.
10. Audit history for important changes and financial records.

## Explicitly out of scope for the first release

- AI recommendations or automated tenant scoring.
- Public tenant blacklists or unverified reputation labels.
- Automated legal decisions or claims that a listing guarantees ownership.
- Complex accounting, tax filing, or full property investment analytics.
- Native mobile applications before the core web workflow is validated.
- Direct payment processing until provider and regulatory requirements are established.

## Trust, privacy, and safety requirements

- Collect the minimum personal information necessary.
- Do not expose identity documents, contact details, or financial histories publicly.
- Tenant screening and references must be consent-based, relevant, and reviewable.
- Do not create public blacklists or label people as bad tenants based on unverified claims.
- Provide a way to correct inaccurate records and record disputes.
- Verify that a landlord or agent is authorised to advertise a property; distinguish platform checks from legal proof of ownership.
- Restrict users to properties, tenants, and financial records they are authorised to access.
- Keep an audit trail for changes to tenancy terms, rent records, and payment entries.

## Initial domain model

- User
- Role / Membership
- Landlord Profile
- Tenant Profile
- Property
- Unit
- Listing
- Viewing Request
- Rental Application
- Tenancy
- Rent Charge
- Payment
- Receipt
- Maintenance Request
- Property Inspection
- Notification
- Audit Event

A property can contain many rentable units. A unit can have many listings over time, but should not have overlapping active tenancies unless the product explicitly supports shared occupancy. Payments must be recorded separately from rent charges so that partial payments and reconciliation remain accurate.

## Initial non-functional requirements

- Secure authentication and server-side role/permission checks.
- Tenant and landlord data isolation.
- Reliable financial calculations using integer monetary amounts and explicit currency (initially UGX); never use floating-point values.
- Time-zone-aware dates and clearly defined rent due-date rules.
- Search that remains usable on mobile and slower connections.
- Accessible, responsive interface.
- Backups, error logging, and auditable administrative actions.
- Tests for rent schedules, partial payments, balances, permissions, and tenancy date boundaries.

## Reviewed first-release architecture

- **Website:** Next.js and TypeScript.
- **Android, iOS and Windows:** Flutter.
- **Backend:** Django and Django REST Framework, organised as a modular monolith.
- **Database:** PostgreSQL.
- **Background work:** introduce Redis and a worker when scheduled jobs and notifications require them; do not make them mandatory for the first marketplace slice.
- **Media:** object storage with separate public listing media and private documents.
- **API:** shared versioned REST API for every client.
- **Integrations:** email/SMS first; Mobile Money and bank integrations after provider, security and compliance validation.

This is the reviewed architecture baseline. Hosting adapters, provider limits and integration details must still pass deployment validation before production use.

## Architecture documentation

The reviewed technical baseline is documented separately:

- [Master product roadmap](docs/MASTER_ROADMAP.md)
- [Product requirements](docs/PRODUCT_REQUIREMENTS.md)
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API specification](docs/API_SPECIFICATION.md)
- [Security architecture](docs/SECURITY_ARCHITECTURE.md)
- [Deployment architecture](docs/DEPLOYMENT_ARCHITECTURE.md)
- [Architecture decision records](docs/ARCHITECTURE_DECISIONS.md)

## First discovery tasks

1. Interview a small group of landlords, tenants, and agents in Kampala.
2. Validate the most painful parts of listing, viewing, application, rent collection, and arrears follow-up.
3. Agree on the first property types and neighbourhoods to support.
4. Define listing verification and dispute-handling rules.
5. Confirm payment recording and receipt expectations.
6. Turn the validated workflow into user stories and acceptance criteria.
7. Validate the architecture against the first user journeys before implementation.

## Working definition of success

A landlord can publish a real available unit, a tenant can find it and request a viewing, the landlord can accept an application and create a tenancy, and both parties can see an accurate rent schedule and payment balance.

---

*This document is the initial product discovery baseline. It is intentionally a working draft and should be updated as real users validate or challenge the assumptions.*
