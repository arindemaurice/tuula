# Tuula — Overview

> Consolidated documentation. Merged from: MASTER_ROADMAP.md, PRODUCT_REQUIREMENTS.md, USER_JOURNEYS.md, UI_UX_GUIDELINES.md


---

<!-- Source: MASTER_ROADMAP.md -->

# TUULA
## Master Product Roadmap, System Workflow & Development Blueprint

**Product:** Tuula  
**Tagline:** Smarter Renting. Better Living.  
**Launch market:** Uganda  
**Initial geographical focus:** Kampala  
**Long-term market:** Uganda and wider East Africa  
**Product direction:** A connected rental ecosystem  
**Document purpose:** Master reference for product planning, architecture, development, testing, deployment and expansion.

> **Scope note:** This document consolidates the Tuula discussions and research into one roadmap. It excludes competitor names while retaining market lessons. It distinguishes established product direction from proposed features, pilot targets and items requiring validation. It is a planning baseline, not a claim that the features have already been implemented or that legal compliance has already been certified.

---

# 1. Product vision

Tuula is a Uganda-first, multi-platform rental ecosystem connecting tenants, landlords, property managers, rental agents, caretakers and property service providers.

Its goal is to make renting and managing property easier, safer, more transparent and more organised.

Tuula should support the complete rental lifecycle:

1. Property registration and onboarding.
2. Property and unit management.
3. Property advertising and discovery.
4. Enquiries and communication.
5. Property viewing.
6. Rental applications and tenant selection.
7. Tenancy agreements.
8. Move-in and inspections.
9. Rent scheduling and collection records.
10. Receipts and financial reporting.
11. Maintenance and repairs.
12. Lease renewals.
13. Move-out and deposit settlement.
14. Disputes, complaints and reporting.
15. Property portfolio analysis.

Tuula is not merely a website where landlords post photographs of vacant rooms. It is intended to become the operating platform connecting property discovery, tenancy management, financial administration and trust.

**Positioning:** One platform for discovering, renting and managing property.

## Product principles

- Trust before growth.
- Accurate property information.
- Transparent financial records.
- Tenant-friendly access.
- Landlord-friendly management.
- Security and privacy by design.
- Mobile-first experiences.
- Shared information across platforms.
- Clear accountability for important actions.
- Modular development and controlled expansion.
- Build the whole ecosystem conceptually, but implement it in tested stages.

# 2. Problems Tuula solves

## 2.1 Landlord problems

- Difficulty finding tenants and filling vacant units.
- Long vacancy periods and lost rental income.
- Late rent, skipped payments and arrears.
- Poor rent collection records.
- Difficulty tracking multiple properties and individual units.
- Poor communication with tenants.
- Unrecorded maintenance expenses.
- Difficulty managing caretakers, staff and agents.
- Unclear occupancy and vacancy information.
- Difficulty tracking deposits, deductions and refunds.
- Difficulty monitoring property performance.

## 2.2 Tenant problems

- Fake property advertisements and properties that do not exist.
- Advertisements posted by unauthorised people.
- Properties already occupied but still advertised.
- Misleading rent, deposit or property details.
- Copied or misleading property photographs.
- Wasted transport and viewing expenses.
- Difficulty finding suitable properties within budget.
- Poor communication with advertisers.
- Unclear rental terms.
- Disagreements over deposits.
- Difficulty obtaining payment records.
- Slow maintenance responses.

## 2.3 Agent and property-manager problems

- Difficulty coordinating several properties and landlords.
- Poor communication and inconsistent records.
- Unclear authority to advertise.
- Difficulty tracking enquiries, viewings and commissions.
- Limited visibility into property performance.
- Difficulty managing staff and permissions.

Tuula must address these problems through connected workflows, not isolated screens.

# 3. Users, roles and account model

## 3.1 Tenant

Tenants should be able to register, manage profiles, discover and save properties, contact advertisers, request viewings, submit applications, review rental terms, access agreements, view rent schedules and payment history, obtain receipts, submit maintenance requests, receive reminders, request renewals, report suspicious listings and access move-in/move-out records.

## 3.2 Landlord

Landlords should be able to register, create organisations or individual profiles, create properties and units, publish listings, manage vacancies, review enquiries and applications, create tenancy records, record rent and deposits, issue ordinary receipts, track arrears, manage maintenance, assign staff, view financial reports and monitor occupancy and performance.

## 3.3 Property manager

Property managers should be able to manage multiple landlords' portfolios, properties, units, tenants, maintenance, rent collection records, reports and assigned staff. Access must be limited to the properties and actions authorised by each landlord or organisation.

## 3.4 Rental agent

Agents should be able to create professional profiles, submit verification information, obtain permission to advertise, manage authorised listings, follow up enquiries, schedule viewings, track applications and agreed commissions, and work with multiple landlords where authorised.

## 3.5 Caretakers and staff

Landlords and managers should be able to assign scoped permissions, such as viewing assigned properties, confirming unit availability, recording maintenance issues, confirming inspections or recording payments where authorised. Staff must not automatically receive access to an entire portfolio.

## 3.6 Service providers

Potential providers include plumbers, electricians, cleaners, painters, maintenance technicians, security providers and inspection services. Later workflows should support provider profiles, verification, service requests, quotations, assignments, job updates, completion evidence, reviews and transaction records.

## 3.7 Platform administrators and moderators

Administrators should manage users, organisations, properties, listings, verification, reports, moderation, appeals, subscriptions, platform operations, analytics and security events.

## 3.8 Account architecture rules

One user may hold multiple roles and belong to multiple organisations. For example, a person may be both a landlord and tenant; an agent may work with multiple landlords; a manager may manage several organisations; and a landlord may assign different caretakers to different properties.

Separate:
- User accounts.
- Organisations.
- Organisation memberships.
- Roles.
- Permissions.
- Property assignments.
- Resource-level access.

Do not model one user as one landlord with one property. All permissions must be enforced server-side and scoped to the relevant organisation, property or resource.

# 4. Property, unit, listing and tenancy model

This separation is a foundational architectural requirement.

## 4.1 Property

A property represents a physical building or premises, such as an apartment building, house, rental-room block, hostel or commercial building.

Property information may include name, owner or managing organisation, physical address, district, neighbourhood, coordinates, property type, description, facilities, shared amenities, photographs, management status and verification records.

## 4.2 Unit

A unit is an individual rentable space within a property: a single room, bedsitter, one-bedroom or two-bedroom apartment, shop, office or hostel room.

Each unit has its own rent, deposit, availability, occupancy, amenities, rental terms, photographs where relevant, maintenance history and tenancy history.

Example: one Ntinda apartment building may contain four two-bedroom apartments, six one-bedroom apartments and ten bedsitters. These must be separate units under one property.

## 4.3 Listing

A listing is an advertisement for one or more available units. It should reference the actual unit(s), advertiser, rent, deposit, availability, media, description, location, amenities, terms, publication status, verification information, publication date and last availability confirmation.

Do not advertise an entire building as vacant when only one unit is available.

## 4.4 Tenancy

A tenancy represents the actual rental relationship. It links tenant, landlord, property, unit, agreement, rent terms, deposit terms, start/end dates, payment schedule and tenancy status.

A property, unit, listing and tenancy must remain separate entities. Historical listings and tenancies must be retained without overwriting the underlying property record.

# 5. Complete rental lifecycle workflow

## A. Registration and onboarding

1. User opens Tuula and creates an account.
2. User verifies contact information.
3. User completes the minimum required profile.
4. User selects a role or accepts an organisation invitation.
5. Additional verification is requested where appropriate.
6. The platform assigns permissions based on roles and memberships.
7. User receives access to the relevant dashboard.

Support secure authentication, password recovery, session management and account security.

## B. Landlord and property onboarding

1. Landlord creates an individual or organisation profile.
2. Landlord enters property information.
3. Landlord adds individual rental units.
4. Landlord uploads photographs and relevant media.
5. Landlord enters rent, deposit, amenities, availability and rental terms.
6. Landlord submits verification evidence where requested.
7. Tuula reviews the submitted information.
8. Landlord receives an approval, rejection or request for additional information.

## C. Listing publication

1. Advertiser selects a unit or set of units.
2. Advertiser creates a listing.
3. System validates required information.
4. System checks possible duplicates and suspicious patterns.
5. Listing enters moderation where required.
6. Listing is approved, rejected or returned for correction.
7. Approved listing becomes publicly discoverable.
8. Listing status and publication history are recorded.

## D. Tenant discovery

Support search by location, district, neighbourhood, property type, unit type, rent range, deposit range, bedrooms, bathrooms, amenities, furnishing, availability and verification information.

Provide map and list/grid views, sorting, saved searches, favourites, recently viewed listings, relevant recommendations and shareable listing pages.

## E. Enquiries and communication

1. Tenant opens a listing and reviews price, deposit and availability.
2. Tenant submits an enquiry.
3. Advertiser receives a notification.
4. Advertiser responds.
5. Conversation is linked to the listing.
6. Tenant requests a viewing.
7. Both parties receive the relevant details.

Preserve relevant communication records while protecting personal information.

## F. Viewings

1. Tenant requests a viewing.
2. Advertiser proposes a date and time.
3. Tenant confirms or requests a change.
4. Viewing is scheduled and reminders are sent.
5. Viewing takes place.
6. Outcome is recorded.
7. Tenant may proceed with an application.

Future enhancements may include check-in confirmation and evidence of completed viewings.

## G. Rental applications

1. Tenant selects a unit and submits an application.
2. Landlord or authorised agent receives it.
3. Reviewer assesses the application.
4. Additional information may be requested.
5. Application is accepted, rejected or withdrawn.
6. Decision and reason/status are recorded appropriately.
7. Applicant receives a notification.

Applications must be handled fairly and securely. Do not create a public tenant blacklist.

## H. Agreement and tenancy creation

1. Landlord confirms rental terms.
2. Parties review rent, deposit and other conditions.
3. Agreement is prepared using an approved process/template.
4. Parties review and sign through a legally appropriate process.
5. Agreement is stored securely.
6. Tenancy record is created.
7. Unit occupancy and listing availability are updated.
8. Tenant receives access to their tenancy dashboard.

Agreement templates and signing workflows require review by a qualified Ugandan legal professional.

## I. Move-in

1. Parties confirm the move-in date.
2. Property condition is inspected.
3. Inspection checklist, photographs and notes are recorded.
4. Meter readings and access/key arrangements may be recorded.
5. Deposit and initial rent records are confirmed.
6. Move-in report is stored.
7. Tenancy becomes active.

## J. Rent management

Support monthly or other agreed rent schedules, due dates, advance rent, partial payments, deposits, refunds, deductions, adjustments, payment history, arrears, reminders, receipts and financial reports.

Every payment must be linked to the correct tenant, tenancy and financial obligation.

## K. Maintenance

1. Tenant submits a request with description and optional photos/video.
2. Landlord or manager receives notification.
3. Request is reviewed and assigned.
4. A technician or service provider may be selected.
5. Quotation and approval may be recorded.
6. Work takes place.
7. Completion evidence is uploaded.
8. Tenant or manager confirms the result.
9. Maintenance history is retained.

Suggested statuses: Submitted, Under review, Assigned, Awaiting approval, In progress, Completed, Rejected and Cancelled.

## L. Lease renewal

1. System identifies approaching end dates.
2. Landlord and tenant receive reminders.
3. Parties discuss renewal.
4. Proposed terms are recorded.
5. Agreement is renewed or replaced through an appropriate process.
6. New dates and rent schedules are recorded.
7. Historical tenancy information is preserved.

## M. Move-out and deposit settlement

1. Tenant or landlord initiates move-out.
2. Move-out date is recorded.
3. Inspection is scheduled and completed.
4. Property condition is documented.
5. Outstanding rent and other agreed obligations are calculated.
6. Deposit terms and proposed deductions are reviewed.
7. Supporting evidence is retained.
8. Refund or outstanding balance is recorded.
9. Parties receive final records.
10. Tenancy is closed.
11. Unit availability is updated only when confirmed.
12. Listing may be republished.

Ordinary wear and tear must not automatically be treated as damage.

# 6. Tuula Trust & Safety

Trust and safety must be part of the first public marketplace release.

## 6.1 Verification distinctions

Use precise labels:
- **Identity checked:** relevant identity information was checked.
- **Authority to advertise checked:** evidence supports the advertiser's authority.
- **Property checked:** available evidence supports the property's existence and advertised details.
- **Needs review:** information is incomplete, stale or requires further examination.

A verified phone number or identity document does not prove property ownership. A physical visit does not automatically prove legal ownership. Each badge must explain exactly what was checked and when.

## 6.2 Fake-property reporting

Every public listing must have a Report Listing function.

Supported reasons:
- `property-does-not-exist`
- Advertiser not authorised.
- Incorrect or misleading rent.
- Incorrect or misleading deposit.
- Already occupied or unavailable.
- Duplicate or copied listing.
- Suspected payment or deposit fraud.
- Fake or misleading photographs.
- Other suspicious activity.

## 6.3 Reporting workflow

1. User selects Report Listing.
2. User selects a reason.
3. User may add details and supporting evidence.
4. System creates a unique report reference.
5. Report is linked to the listing.
6. System preserves a snapshot of the reported listing state.
7. Report enters a moderator queue.
8. Moderator reviews available evidence.
9. Advertiser may be asked to respond.
10. Moderator records findings and decision.
11. Proportionate action is taken.
12. Reporter is informed where appropriate.
13. Advertiser may appeal.
14. Appeal is reviewed and final outcome recorded.

A report is an allegation, not automatic proof of fraud or grounds for automatic punishment.

## 6.4 Moderation actions

Possible outcomes include no action, request more information, request correction, mark listing as needing review, temporarily restrict publication, remove a listing, restrict an account where justified or escalate suspected serious misconduct through appropriate channels.

Every action requires a reason, responsible moderator, timestamp and audit record.

## 6.5 Fraud-pattern monitoring

Potential signals include:
- Duplicate photographs across unrelated listings.
- Repeated contact details across unrelated properties.
- Unusual rent changes.
- Several unrelated accounts advertising the same unit.
- Repeated complaints about nonexistent properties.
- Listings still active after confirmed occupancy.
- Suspicious deposit requests.
- Unusual listing creation/removal patterns.

Automated detection should flag cases for human review, not automatically declare users fraudulent.

## 6.6 Availability freshness

Proposed initial default: advertisers reconfirm availability every 14 days. Unconfirmed listings are marked as needing confirmation and may lose prominence. Confirmed unavailable listings are unpublished. Keep confirmation history. Validate the interval during the pilot.

## 6.7 Payment safety

The initial marketplace should not hold tenant rent or deposits. Display agreed rent and deposit terms, encourage viewing and agreement review before payment, show the precise scope of advertiser verification, support suspicious-payment reports and only record/accept payments through authorised workflows. Do not claim payment protection unless it actually exists. Do not create public blacklists of landlords or tenants.

# 7. Financial management

Financial management is a core product capability.

## 7.1 Rent schedules

Each tenancy schedule should identify amount due, due date, payment frequency, tenancy, outstanding balance and payment status.

## 7.2 Payment methods

Initially support manual recording of cash, bank transfer, mobile money and other agreed methods. Preserve who recorded a manual payment and when.

## 7.3 Payment statuses

Pending, Successful, Partially paid, Failed, Reversed, Refunded and Overdue.

## 7.4 Partial-payment example

If UGX 500,000 is due and UGX 300,000 is paid, record UGX 500,000 due, UGX 300,000 paid and UGX 200,000 outstanding. Never make the remaining amount disappear.

## 7.5 Deposits

Record amount, written terms, payment date, refund conditions, proposed deductions, supporting evidence, refund amount and final settlement.

## 7.6 Ordinary receipts

Receipts should include receipt reference, tenant, landlord, property and unit, tenancy, amount, payment method, date, recorded-by information and applicable balance.

Tuula ordinary receipts must not be presented as official EFRIS receipts.

## 7.7 Financial ledger

Use an auditable, append-oriented ledger. Do not silently overwrite successful transactions. Corrections should be represented through reversals or adjustments with references and audit history.

## 7.8 Financial reports

Provide expected rent, collected rent, outstanding rent, arrears, deposits held, refunds, maintenance expenses, income by property/unit, monthly revenue and property performance. Support appropriate exports.

# 8. Property operations, maintenance and inspections

## Maintenance

Support request creation, assignment, priority, deadlines, quotations, approvals, expenses, evidence, completion and status history.

## Inspections

Support move-in, routine, maintenance and move-out inspections. Each inspection should capture date, responsible person, property/unit, checklist, photos, notes and acknowledgement/sign-off where appropriate.

## Occupancy management

Suggested unit states: Available, Reserved or application in progress, Occupied, Under maintenance, Unavailable and Archived.

Prevent conflicting active tenancies for the same unit and period unless a specifically supported arrangement permits it.

# 9. Search, communication and notifications

## Search

Provide filters, sorting, saved searches, favourites, map discovery and shareable listing pages.

## Communication

Support listing enquiries, tenant-landlord conversations, viewing coordination, maintenance communication and administrative notifications.

## Notification channels

- Email.
- SMS.
- In-app notifications.
- Push notifications.

Events include new enquiries, viewing requests and confirmations, application decisions, agreements, upcoming and overdue rent, payment confirmation, maintenance updates, lease renewal, move-out, verification decisions and report outcomes.

Respect notification preferences and avoid exposing sensitive information in insecure channels.

# 10. Complete product modules

Organise the system into logical modules:

1. Identity and authentication.
2. User profiles.
3. Organisations.
4. Memberships and permissions.
5. Property management.
6. Unit management.
7. Listings.
8. Search and discovery.
9. Favourites and saved searches.
10. Enquiries.
11. Messaging.
12. Viewings.
13. Applications.
14. Tenancies.
15. Agreements and documents.
16. Move-in and move-out.
17. Rent schedules.
18. Payments.
19. Receipts.
20. Financial ledger.
21. Deposits and refunds.
22. Arrears and reminders.
23. Maintenance.
24. Inspections.
25. Agents.
26. Service providers.
27. Verification.
28. Trust and safety.
29. Reporting and appeals.
30. Notifications.
31. Subscriptions.
32. Analytics.
33. Platform administration.
34. Audit and security.
35. Integrations.

These are logical modules, not a requirement to create separate microservices.

# 11. Cross-platform product strategy

The four primary products are Android, iOS, Windows and the website. macOS and Linux, including Kali Linux compatibility, are future expansion targets.

## 11.1 Android

Flutter application supporting registration, tenant and landlord dashboards, discovery, listing management, enquiries, viewings, applications, tenancy access, rent/payment history, maintenance, notifications, reporting and support.

## 11.2 iOS

Provide the same core workflows and shared data as Android. Test iOS navigation, permissions, notifications, camera/photo access, file uploads, authentication, device compatibility and App Store requirements.

## 11.3 Windows

Provide a productive desktop experience for landlords, property managers, agents and administrators. Include portfolio dashboards, property/unit management, tenant administration, financial reports, rent administration, maintenance, applications, moderation, document management, exports and desktop notifications.

Do not simply enlarge a phone interface. Design desktop workflows for productivity.

## 11.4 Website

The website is a primary product.

**Public website:**
- Tuula introduction and how it works.
- Public property marketplace.
- Search-engine-friendly property pages.
- Registration and login.
- Trust and safety information.
- Contact and support.
- Privacy and legal documents.

**Authenticated web portal:**
- Tenant dashboard.
- Landlord dashboard.
- Property manager dashboard.
- Agent dashboard.
- Administration dashboard.
- Property/unit management.
- Financial records.
- Reports and document access.

## 11.5 Future desktop platforms

After the primary products are stable, expand to macOS and Linux. Test Kali Linux, but target general Linux compatibility rather than Kali-specific behaviour.

## 11.6 Shared-data rule

All platforms must use one central backend and shared records. For example, a unit's availability updated on Windows must be reflected on Android, iOS and the website. Do not maintain separate rental databases per platform.

# 12. Technical architecture

## Recommended stack

| Layer | Technology |
|---|---|
| Android and iOS | Flutter |
| Windows desktop | Flutter |
| Website | Next.js and TypeScript |
| Website styling | Tailwind CSS |
| Backend | Python and Django REST Framework |
| Database | PostgreSQL |
| Background jobs | Redis and Celery |
| File storage | Secure object storage |
| API | REST |
| Deployment | Docker-based infrastructure |
| Version control | Git and GitHub |

## Architecture approach

Start with a modular monolith, not microservices. Keep modules separated in code and responsibilities while maintaining a manageable initial deployment.

Suggested backend apps:

```
accounts/
organisations/
memberships/
properties/
units/
listings/
search/
enquiries/
messaging/
viewings/
applications/
tenancies/
agreements/
finance/
payments/
receipts/
maintenance/
inspections/
agents/
service_providers/
verification/
trust_safety/
notifications/
subscriptions/
analytics/
audit/
integrations/
```

## Technical principles

1. API-first architecture.
2. Centralised authentication.
3. Multi-tenant organisation support.
4. Scoped server-side permissions.
5. Separate property, unit, listing and tenancy entities.
6. Auditable financial records.
7. Secure document and photograph storage.
8. Background processing for reminders.
9. Automated testing.
10. Versioned APIs.
11. Logging and monitoring.
12. Backup and recovery planning.

# 13. Database entities and relationships

Important entities include User, UserProfile, Organisation, OrganisationMembership, Role, Permission, Property, Unit, Listing, ListingMedia, AvailabilityConfirmation, VerificationRecord, Enquiry, Conversation, Message, Viewing, Application, Tenancy, Agreement, Inspection, RentSchedule, Payment, LedgerEntry, Receipt, Deposit, Refund, MaintenanceRequest, MaintenanceAssignment, ServiceProvider, Report, Appeal, Notification, Subscription and AuditEvent.

Key relationships:

- One organisation can manage multiple properties.
- One property can contain multiple units.
- One unit can have multiple historical listings.
- One unit can have multiple historical tenancies.
- One listing can receive multiple enquiries.
- One application belongs to a specific applicant and unit.
- One tenancy can have multiple rent obligations.
- One rent obligation can receive multiple payments.
- Payments can have associated receipts and ledger entries.
- A report references the relevant listing and preserves the reported state.
- One user can have multiple organisation memberships.

Protect financial and moderation records with strong auditability.

# 14. Uganda market and localisation strategy

Uganda is the initial market, with Kampala as the first geographical focus. The product should be designed to expand to Wakiso, Mukono, Entebbe, Jinja and other districts.

Support locally relevant categories:
- Single rooms.
- Bedsitters.
- Muzigo/tenement rooms.
- Apartments.
- Residential houses.
- Shared accommodation.
- Hostels and student accommodation.
- Commercial premises.
- Offices and shops.

UBOS 2024 census research discussed during planning indicated that 70.0% of Kampala households lived in rented dwellings, 24.8% of households nationally lived in rented buildings, and 55% of Kampala households lived in tenement dwellings. These figures support a broad rental-property model. They do not by themselves prove demand for Tuula; pilot research must validate actual demand.

Localisation requirements:
- Uganda Shillings as default currency.
- Uganda phone-number handling.
- Local districts and neighbourhoods.
- Mobile-money support.
- SMS notifications.
- Low-bandwidth optimisation.
- Mobile-first usability.
- Clear rental prices and deposits.
- Locally relevant property categories.

# 15. Legal, regulatory and compliance requirements

These requirements must be reviewed before commercial launch. This section records planning considerations, not legal advice or a compliance certification.

## 15.1 Landlord and Tenant Act 2022

Tuula workflows must account for applicable statutory requirements concerning rent agreements, written receipts, advance rent, security deposits, maintenance responsibilities and deposit deductions.

Research discussed during planning identified restrictions on advance rent for certain monthly tenancies, a security-deposit limit of one month's rent or one-twelfth of annual rent (whichever is less), written deposit terms and protection against withholding deposits for ordinary wear and tear.

Have a qualified Ugandan lawyer review agreement templates and automated rental workflows. Confirm the current statutory text and application before implementation.

## 15.2 Data protection and privacy

Tuula will process names, phone numbers, identity information, property addresses, tenancy agreements, payment records, references and fraud reports.

Plan for compliance with Uganda's Data Protection and Privacy Act 2019 and applicable regulations:
- Privacy policy.
- Clear collection purposes and lawful processing records.
- Appropriate consent where required.
- Access and correction workflows.
- Data retention policy.
- Secure storage and access controls.
- Breach response procedure.
- Data-subject request handling.
- Data Protection and Privacy Office registration assessment and compliance.

Research discussed during planning identified registration and annual renewal obligations for applicable data controllers, collectors and processors. Confirm current requirements and fees directly with the PDPO.

## 15.3 EFRIS and rental income

URA guidance discussed during research indicated rental estate activities were brought into EFRIS from 1 July 2025, subject to applicable requirements and exemptions. Research also identified a published rental-income exemption threshold of UGX 2,820,000 annually; confirm current applicability with URA.

Distinguish ordinary Tuula payment receipts from official EFRIS electronic receipts/invoices. Do not claim Tuula issues official EFRIS documents until an authorised, tested integration exists. Investigate integration for eligible landlords.

## 15.4 Real estate agent regulation

Monitor Ugandan real estate agent regulatory developments. Distinguish identity verification, business-detail verification, authority to advertise and external professional licence checks. Platform verification must not be represented as proof of a legal licence.

# 16. Payment integrations

Investigate:
- MTN Mobile Money.
- Airtel Money.
- Bank payment services.
- Licensed payment aggregators.

The MTN MoMo developer platform has API capabilities for collections, transfers, transaction status and related operations. The Airtel Africa developer platform offers payment integration capabilities subject to Uganda-specific onboarding and availability.

Implementation must cover:
- Payment initiation.
- Provider callback handling and verification.
- Transaction status polling.
- Idempotency.
- Reconciliation.
- Failed-payment handling.
- Timeouts.
- Reversals and refunds.
- Receipts.
- Audit records.

A successful API request is not proof that funds were received. Do not treat a mutable balance as the sole financial truth; use auditable transaction and ledger records. Confirm provider contracts, fees, settlement timing and regulatory requirements before selecting an integration.

# 17. Monetisation strategy

Potential revenue streams:

## Tenant discovery
Keep basic discovery free. Do not charge tenants merely to contact landlords.

## Individual landlords
Potential free basic, professional and premium portfolio plans.

## Property managers
Potential per-unit subscriptions, portfolio subscriptions, premium reporting and team-management features.

## Agents
Potential professional subscriptions, lead services and agreed commission arrangements where lawful.

## Service providers
Potential qualified service leads, professional subscriptions and transaction fees where appropriate.

## Promoted listings
Advertisers may pay for additional visibility. Paid placement must never override trust and safety or misrepresent verification status.

## Premium analytics
Advanced financial reporting, portfolio performance, vacancy analysis, arrears trends and forecasting.

Market research discussed during planning identified advertised property-management pricing examples around UGX 50,000–120,000 monthly and per-unit examples around UGX 4,000–6,000 monthly. Some were promotional or not independently confirmed as current. These are reference observations, not approved Tuula prices. Validate willingness to pay through interviews and pilots.

# 18. Development roadmap and release phases

Development is staged. Every phase must have working deliverables, tests, documentation and acceptance criteria.

## Phase 0: Product foundation and architecture
- Finalise requirements and user journeys.
- Finalise roles and permission model.
- Design database relationships.
- Define API contracts.
- Establish repository and project structure.
- Establish development environments and coding standards.
- Define security baseline.
- Create UI design system.
- Create documentation and Git branching strategy.

**Deliverable:** Approved architecture and development foundation.

## Phase 1: Backend and identity
- Registration and authentication.
- User profiles.
- Roles and permissions.
- Organisations and memberships.
- Audit logging.
- API versioning.
- Database migrations.

**Deliverable:** Working backend and secure account foundation.

## Phase 2: Shared Flutter application foundation
- Navigation and design system.
- Login and registration.
- Role-aware dashboards.
- API integration.
- Profile management.
- Session and error handling.
- Establish shared Android, iOS and Windows application architecture.

**Deliverable:** Working Flutter application foundation, with Android as the first device target.

## Phase 3: Property and unit management
- Property creation and editing.
- Unit creation and editing.
- Availability.
- Media.
- Amenities and location.
- Property status.
- Staff assignments.

**Deliverable:** Functional property-management system.

## Phase 4: Marketplace and discovery
- Listing creation and editing.
- Listing moderation.
- Public property pages.
- Search and filters.
- Favourites and saved searches.
- Map discovery and sharing.
- Availability freshness.

**Deliverable:** Functional rental marketplace.

## Phase 5: Trust and safety
- Advertiser and property verification.
- Fake-property reporting.
- Duplicate detection.
- Moderator dashboard.
- Evidence handling.
- Appeals.
- Audit trail.
- Availability review.

**Deliverable:** Trust and Safety ready before public marketplace release.

## Phase 6: Enquiries, viewings and applications
- Enquiries.
- Messaging.
- Viewing scheduling and reminders.
- Applications.
- Application review and decisions.
- Status history.

**Deliverable:** Complete pre-tenancy workflow.

## Phase 7: Agreements and tenancy
- Agreement preparation and storage.
- Tenancy creation.
- Tenant assignment.
- Occupancy tracking.
- Move-in records and inspections.
- Renewals.
- Move-out and deposit settlement.

**Deliverable:** Tenancy-management foundation.

## Phase 8: Financial management
- Rent schedules.
- Manual payments.
- Partial payments.
- Deposits.
- Receipts.
- Arrears.
- Refunds.
- Reconciliation.
- Financial ledger.
- Reports and reminders.

**Deliverable:** Functional rental financial management.

## Phase 9: Maintenance and service providers
- Maintenance requests.
- Technician assignment.
- Quotations and approvals.
- Work tracking.
- Completion evidence.
- Service-provider profiles.
- Inspection workflows.

**Deliverable:** Connected property operations.

## Phase 10: Windows experience
- Portfolio management.
- Administrative workflows.
- Financial reporting.
- Tenant administration.
- Listing moderation.
- Document management.
- Desktop notifications.
- Installer and update system.

**Deliverable:** Tested Windows desktop application.

## Phase 11: iOS application
- iOS integration.
- Device permissions.
- Push notifications.
- File and photo handling.
- Authentication.
- Real-device testing.
- Signing and distribution preparation.

**Deliverable:** iOS application ready for distribution.

## Phase 12: Website
- Public website.
- Search-engine-friendly property pages.
- Public marketplace.
- Registration and login.
- Authenticated portals and role dashboards.
- Responsive layouts.
- SEO, accessibility, performance and security.

**Deliverable:** Complete Tuula website.

The website, Android, iOS and Windows are all primary products. The implementation order is a proposed sequence, not a lower product priority for the website.

## Phase 13: Integrations and commercial launch
- Mobile-money integrations.
- SMS and email providers.
- EFRIS feasibility and authorised integration where available.
- Subscriptions and billing.
- Monitoring and backups.
- Disaster recovery.
- Production security review.
- Legal review.
- Customer support.
- Pilot launch.

**Deliverable:** Production-ready Tuula ecosystem.

## Phase 14: Expansion
- macOS.
- Linux, including Kali compatibility.
- Advanced analytics.
- AI-assisted support.
- Fraud-pattern analysis.
- Service-provider marketplace expansion.
- East African localisation.

**Deliverable:** Expanded rental ecosystem.

# 19. Administration and platform operations

The administration dashboard should provide user and organisation management, account restrictions, property review, listing approval, verification review, report queues, appeals, payment monitoring, subscription administration, notifications, activity logs, security events, analytics and support cases.

Sensitive administrative actions require appropriate permissions and audit events. High-risk actions should require additional confirmation and, where justified, separation of duties.

# 20. Security and privacy baseline

Apply security requirements across every platform:
- Secure authentication and password hashing.
- Role-based and resource-scoped permissions.
- Multi-factor authentication where appropriate.
- Secure API access and rate limiting.
- Input validation.
- File upload validation and malware scanning where feasible.
- Encryption in transit.
- Secure storage of sensitive data.
- Session expiry and revocation.
- Audit logging.
- Secure backups.
- Secrets management.
- Dependency monitoring.
- Vulnerability testing.
- Incident response.
- Data retention and deletion procedures.

Access rules:
- Tenants cannot access other tenants' agreements or payment history.
- Agents cannot access properties without required authorisation.
- Caretakers only see assigned properties and permitted records.
- Landlords cannot access another landlord's private portfolio.
- Administrative access is permissioned and audited.

# 21. Testing and quality assurance

Every release must be tested before deployment.

## Backend tests
Authentication, permissions, property creation, unit management, listing publication, applications, tenancy creation, payment calculations, partial payments, ledger integrity, reports, file access and moderation.

## Mobile tests
Android and iOS devices, different screen sizes, navigation, authentication, notifications, file uploads, camera access, poor network conditions and offline-friendly behaviour.

## Windows tests
Installation, updates, authentication, dashboards, file handling, notifications, reports, exports and permissions.

## Website tests
Responsive layouts, browser compatibility, SEO, search, registration, login, accessibility, performance and security.

## End-to-end journeys
Test complete journeys:
1. Landlord creates a property and units.
2. Landlord publishes a listing.
3. Tenant discovers it and enquires.
4. Tenant requests a viewing and applies.
5. Landlord accepts.
6. Agreement is created.
7. Tenancy becomes active.
8. Rent is recorded and a receipt generated.
9. Maintenance is requested and completed.
10. Tenancy is renewed or closed.

Test failure paths and exceptional cases, not only successful journeys.

# 22. Deployment and release management

Maintain separate Development, Testing, Staging and Production environments.

Use automated build and testing pipelines. Every release should have a version number, release notes, tested build, migration review, backup plan, rollback plan, security checks and platform compatibility checks.

Distribution targets:
- Android: Google Play and controlled testing distribution.
- iOS: TestFlight and App Store.
- Windows: signed installer and appropriate distribution channel.
- Website: production hosting with HTTPS.

Android and Windows development can begin on the existing Windows development machine. Standard local iOS compilation and signing require macOS and Xcode; arrange access to a Mac or a suitable cloud build service when the iOS phase begins.

# 23. Analytics and business intelligence

## Landlord analytics
- Total properties and units.
- Occupied and vacant units.
- Expected and collected rent.
- Arrears.
- Maintenance expenses.
- Enquiries and viewing conversions.
- Vacancy duration.

## Agent analytics
- Active listings.
- Enquiries and viewings.
- Applications.
- Successful rentals.
- Commission records.

## Platform analytics
- Active landlords and tenants.
- Active properties and units.
- Published listings.
- Genuine enquiries.
- Completed viewings.
- Successful tenancies.
- Report volumes and resolution times.
- Verification outcomes.
- Subscription revenue.
- Platform usage and reliability.

Future intelligent capabilities may include vacancy forecasting, rent performance analysis, fraud-pattern detection, rental market insights, maintenance trend analysis and AI-assisted support. AI should assist decisions, not make unsupported accusations about users.

# 24. Pilot and success measurement

Proposed initial pilot targets:
- 30 active landlords.
- 100 published properties.
- 150 active units.
- 300 tenant registrations.
- 100 genuine enquiries.
- 30 completed viewings.
- 10 successful tenancies.

These are planning targets, not guaranteed results.

Measure:
- Listing-to-enquiry conversion.
- Enquiry-to-viewing conversion.
- Viewing-to-application conversion.
- Application-to-tenancy conversion.
- Average vacancy duration.
- Listings with recently confirmed availability.
- Report resolution time.
- Payment-record accuracy.
- Tenant and landlord retention.
- Platform reliability.

The most important early measure is not downloads. It is whether Tuula helps real landlords find real tenants and helps real tenants secure genuine properties.

# 25. Market research and validation

Conduct structured research with individual landlords, large property owners, property managers, rental agents, tenants, caretakers and service providers.

Investigate:
- How properties are advertised.
- How landlords find tenants.
- How rent is collected.
- How deposits are handled.
- How arrears are tracked.
- How maintenance is organised.
- What users pay for management tools.
- What makes tenants trust a listing.
- What makes landlords trust an applicant.
- What information users are willing to share.
- Which features users actually use.

Market lessons retained from research:
- Listings alone are not sufficient differentiation.
- Rent management is already a competitive product category.
- Mobile-money support is important to local operations.
- SMS and low-friction tenant access matter.
- Property managers need unit-level reporting.
- Availability accuracy is a major trust problem.
- Integrated operations offer a stronger long-term proposition than isolated features.

Validate market demand, pricing and user behaviour through interviews and a real pilot.

# 26. Project management and documentation rules

The private project repository is `arindemaurice/tuula`.

Maintain these documents:
- `README.md`
- `docs/PRODUCT_REQUIREMENTS.md`
- `docs/MASTER_ROADMAP.md`
- `docs/RESEARCH_AND_SYSTEM_BLUEPRINT.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE_DESIGN.md`
- `docs/API_SPECIFICATION.md`
- `docs/DEVELOPMENT_PLAN.md`
- `docs/PLATFORM_SUPPORT.md`
- `docs/TESTING_STRATEGY.md`
- `docs/SECURITY.md`
- `docs/DEPLOYMENT.md`
- `CHANGELOG.md`

Development rules:
1. Do not skip requirements.
2. Do not implement major features without acceptance criteria.
3. Do not break working functionality without a documented reason.
4. Use feature branches.
5. Review code before merging.
6. Run tests before releases.
7. Update documentation when architecture or functionality changes.
8. Keep README accurate.
9. Record important technical decisions.
10. Keep secrets out of source control.
11. Avoid unnecessary dependencies.
12. Do not create microservices prematurely.
13. Do not claim integrations work before testing them.
14. Do not claim legal or regulatory compliance without appropriate review.
15. Preserve backwards compatibility where practical.

# 27. Final product definition

Tuula is a Uganda-first, multi-platform rental ecosystem connecting property discovery, tenancy management, rent administration, maintenance and trust.

**Primary products:**
1. Android application.
2. iOS application.
3. Windows desktop application.
4. Website.

**Future platforms:** macOS and Linux, including Kali Linux compatibility.

**Core users:** tenants, landlords, property managers, agents, caretakers, service providers and platform administrators.

**Core differentiation:**
- Connected rental lifecycle.
- Accurate property and unit records.
- Reliable listing availability.
- Clear, evidence-based verification.
- Fake-property reporting.
- Secure tenancy records.
- Auditable financial management.
- Uganda-first payment and compliance workflows.
- Multi-role access.
- Integrated property operations.

## The development rule

**We build Tuula in stages, but we design the entire ecosystem from the beginning.**

We do not build four unrelated applications. We do not build a marketplace that cannot support tenancy management. We do not build a rent tracker disconnected from real properties and units. We do not treat verification as a decorative badge. We do not treat payments as numbers that can be overwritten.

Every feature must fit into the overall rental lifecycle.

**Tuula: Smarter Renting. Better Living.**


---

<!-- Source: PRODUCT_REQUIREMENTS.md -->

# Tuula Product Requirements

**Product:** Tuula  
**Launch market:** Uganda, beginning with Kampala  
**Product direction:** Phased rental ecosystem  
**Status:** Product discovery baseline  
**Version:** 0.1

## 1. Product vision

Tuula connects tenants, landlords, property managers, rental agents, and service providers through a single rental ecosystem. It supports the rental journey from property discovery and enquiries through applications, tenancy, rent management, maintenance, renewal, and move-out.

The product will be delivered in stages. Each stage must provide a useful, tested workflow before the next stage is introduced.

## 2. User roles

- **Tenant:** searches and saves properties, requests viewings, applies, views tenancy and payment records, requests maintenance, and reports suspicious listings.
- **Landlord:** manages properties and units, publishes listings, reviews enquiries and applications, manages tenancies, and tracks rent.
- **Property manager:** manages assigned properties and tenants with permissions granted by the relevant landlord or organisation.
- **Rental agent:** creates or manages authorised listings, coordinates viewings, and tracks agreed commissions.
- **Service provider:** receives and manages assigned maintenance or property-service jobs in a later stage.
- **Platform administrator/moderator:** reviews listings and reports, manages verification, investigates suspicious activity, and applies proportionate platform restrictions.

A user may hold more than one role. Access must be based on explicit memberships and permissions, not merely on a user-selected role label.

## 3. Phased product scope

### Stage 1: Marketplace and basic trust & safety

- Registration, authentication, and role-aware profiles.
- Landlord and authorised-agent property onboarding.
- Properties containing one or more rentable units.
- Listing details: property type, location, rent, deposit, availability, amenities, rules, and media.
- Public property search and filters.
- Property detail pages and saved properties.
- Tenant enquiries and viewing requests.
- Listing reporting and administrator moderation.
- Basic advertiser and listing verification status indicators.
- Listing status history and audit records.

### Stage 2: Property and tenant management

- Property portfolios and unit management.
- Tenant records and tenancy records.
- Occupancy and vacancy tracking.
- Lease dates and document storage.
- Organisation memberships and scoped staff permissions.
- Property activity history.

### Stage 3: Rent and financial operations

- Rent schedules and due dates.
- Partial, advance, and overpayments.
- Deposits, payment records, receipts, and arrears.
- Manual payment recording and reconciliation.
- Payment reminders and financial reports.
- Later integrations with appropriately authorised Mobile Money and bank providers.

### Stage 4: Tenant services

- Tenant portal.
- Digital tenancy documents and renewal workflows.
- Maintenance requests and job tracking.
- Move-in and move-out inspections.
- Utility and service charge records.
- Notifications and communication history.

### Stage 5: Trust and verification

- Landlord identity and authority checks.
- Property and agent verification workflows.
- Consent-based rental references.
- Reviews, disputes, appeals, and correction workflows.
- More advanced fraud monitoring.

### Stage 6: Ecosystem expansion

- Agent commission management.
- Service-provider marketplace.
- Subscription and promoted-listing features.
- Portfolio analytics and rental insights.
- AI-assisted support and recommendations.
- Configuration for expansion beyond Uganda.

## 4. Stage 1 functional requirements

| ID | Requirement | Priority |
|---|---|---|
| TU-001 | Users can register, authenticate, and verify contact details. | Must |
| TU-002 | Server-side role and permission checks protect all restricted actions. | Must |
| TU-003 | Landlords can create and maintain profiles. | Must |
| TU-004 | Landlords and authorised agents can create and edit properties. | Must |
| TU-005 | A property can contain multiple separately rentable units. | Must |
| TU-006 | Listings support photos and relevant property details. | Must |
| TU-007 | Listings have explicit draft, pending-review, published, unavailable, suspended, and rejected states as applicable. | Must |
| TU-008 | Tenants can search and filter published listings without registering. | Must |
| TU-009 | Tenants can view property details and save properties. | Should |
| TU-010 | Tenants can submit enquiries and viewing requests. | Must |
| TU-011 | Landlords and authorised managers can manage enquiries and viewing requests. | Must |
| TU-012 | Users can report suspicious or misleading listings. | Must |
| TU-013 | Moderators can review reports and take documented action. | Must |
| TU-014 | Important listing changes and moderation actions are auditable. | Must |

## 5. Fake or misleading property reporting workflow

### 5.1 User story

As a tenant or other platform user, I want to report a property that does not exist so that Tuula can investigate the listing and reduce the risk of other people being misled or defrauded.

### 5.2 Report reason

The reporting form must include the reason:

- **Property does not exist** (reason code: `property-does-not-exist`).
- Advertiser is not authorised to advertise the property.
- Incorrect or misleading rent or deposit.
- Property is already occupied or unavailable.
- Duplicate or copied listing.
- Suspected deposit or payment fraud.
- Fake or misleading photographs.
- Other suspicious activity.

The reporter may provide additional explanatory details. Details are optional; the reason code is required. The interface must warn users not to submit passwords, full payment credentials, or unnecessary sensitive personal information.

### 5.3 Submission and handling

1. A user opens the listing's **Report listing** action.
2. The user selects **Property does not exist** or another available reason.
3. The user may add an explanation and relevant evidence.
4. Tuula creates a report with a unique reference, timestamp, listing reference, reporter reference where available, reason code, and report status.
5. The report enters the moderation queue.
6. The system preserves relevant listing details and an appropriate audit snapshot so later edits do not erase the evidence of what was reported.
7. A moderator reviews the report, checks available evidence, and may request further information.
8. Where there is a credible and sufficiently serious risk, the moderator may temporarily suspend or hide the listing while investigating.
9. The advertiser is given an appropriate opportunity to respond, unless temporarily delaying notice is reasonably necessary to protect users or preserve an investigation.
10. The moderator records the decision, evidence considered, reason, action taken, and review date.
11. The reporter is notified of the outcome where appropriate, without disclosing another user's private information.
12. The advertiser can request a review or appeal a moderation decision.

### 5.4 Report and listing states

**Report states:**

- Submitted
- Under review
- Awaiting information
- Action taken
- No violation found
- Closed
- Appealed
- Reopened

**Listing states relevant to moderation:**

- Draft
- Pending review
- Published
- Temporarily suspended
- Rejected
- Unavailable
- Removed

A report does not automatically prove that a listing is fake. A report should trigger review, not an automatic finding of wrongdoing.

### 5.5 Moderator actions

Depending on the evidence and seriousness, authorised moderators may:

- Request clarification or supporting evidence.
- Require the advertiser to reconfirm availability or authority to advertise.
- Temporarily hide or suspend a listing.
- Reject or remove a listing that violates platform rules.
- Restore a listing after review.
- Restrict an account where there is a substantiated policy violation and the restriction is proportionate.
- Escalate suspected criminal conduct through appropriate lawful channels.

Every action must record the acting moderator, timestamp, reason, affected listing/account, and relevant report reference.

### 5.6 Evidence and privacy

- Limit access to reports and supporting evidence to authorised moderation personnel.
- Do not expose the reporter's identity to the advertiser by default.
- Collect only evidence reasonably needed to assess the report.
- Store evidence securely and apply a defined retention policy.
- Preserve relevant audit records when a listing is edited, unpublished, or removed.
- Provide a way to correct inaccurate records and challenge moderation outcomes.
- Do not publicly label a person a fraudster or criminal based only on an allegation.

### 5.7 Acceptance criteria

- A user can submit a report against a specific listing.
- The reason code `property-does-not-exist` is available and stored accurately.
- Additional details can be left blank.
- A successful submission receives a unique report reference.
- The report appears in the authorised moderation queue.
- The listing and report are linked.
- Moderators can inspect the listing history and record a decision.
- A moderator can temporarily suspend and later restore or remove a listing, subject to permissions.
- The advertiser can respond and appeal a decision.
- The reporter's private information is not publicly disclosed.
- A report alone does not automatically mark the advertiser as fraudulent.
- All moderation actions are auditable.

## 6. Trust, safety, and verification principles

- Verify advertiser identity and authority to advertise using proportionate checks.
- Distinguish identity verification from proof of property ownership.
- Clearly communicate what each verification badge means and what checks were performed.
- Do not imply that a verified badge guarantees a property is risk-free.
- Support reporting of fake, duplicate, unavailable, or misleading listings.
- Preserve listing history and moderation evidence.
- Use risk signals to prioritise human review; automated risk scores must not independently declare a person guilty.
- Provide fair notice, response, correction, and appeal processes.
- Do not create public tenant blacklists or publish unverified allegations.
- Payment and deposit guidance must clearly distinguish platform-recorded information from payments actually processed by Tuula.

## 7. Privacy and security requirements

- Collect the minimum personal information needed for each workflow.
- Keep identity documents, contact details, financial records, and report evidence private.
- Enforce server-side authorisation and organisation/property-level data isolation.
- Maintain audit logs for sensitive changes and financial records.
- Use secure file storage and controlled access to uploaded documents.
- Define retention and deletion rules for personal data and evidence.
- Provide processes for correcting inaccurate personal information.
- Apply applicable Ugandan data-protection and consumer-protection requirements.

## 8. Non-functional requirements

- Responsive, mobile-first interfaces.
- Usable on slower connections and lower-end devices.
- Secure authentication and permission enforcement.
- Reliable backups and recovery procedures.
- Auditable administrative and financial actions.
- Decimal-safe money calculations with explicit currency, initially UGX.
- Clear date, time-zone, availability, and rent-due-date rules.
- Accessible forms and clear error messages.
- Automated tests for permissions, listing status transitions, reports, moderation, and audit history.

## 9. Initial domain concepts

- User
- Role
- Organisation
- Membership
- Landlord Profile
- Tenant Profile
- Agent Profile
- Property
- Unit
- Listing
- Listing Media
- Listing Status History
- Enquiry
- Viewing Request
- Rental Application
- Tenancy
- Rent Charge
- Payment
- Receipt
- Maintenance Request
- Property Inspection
- Trust Report
- Report Evidence
- Moderation Case
- Moderation Action
- Appeal
- Notification
- Audit Event

A property can contain multiple units. A listing should identify the unit or units being offered. Reports must reference the listing and retain an appropriate snapshot of the reported state. Access to report evidence and moderation records must be restricted.

## 10. Initial success measures

For the marketplace:

- Active landlords and authorised agents.
- Published and verified listings.
- Percentage of listings with complete and current information.
- Tenant enquiries and viewing requests.
- Enquiry-to-viewing and viewing-to-tenancy conversion.

For trust and safety:

- Number of reports by reason.
- Time to first moderation review.
- Time to resolution.
- Percentage of reports resulting in corrective action.
- Repeat policy violations.
- Appeal outcomes and reversal rates.
- Rate of listings later found to be unavailable or materially misleading.

Metrics should be interpreted carefully. A high number of reports can reflect better reporting access, not necessarily worse platform safety.

## 11. Open decisions before implementation

- Exact identity and property-authority verification methods and providers.
- Whether all listings require approval or only higher-risk listings.
- Moderator staffing, review targets, and escalation rules.
- Evidence retention periods and appeal deadlines.
- Which payment providers and regulatory arrangements are appropriate.
- Initial property categories and Kampala launch areas.

## 12. Working definition of Stage 1 success

A landlord or authorised agent can publish an accurate available unit; a tenant can discover it, request a viewing, and report it if it appears not to exist; and Tuula moderators can investigate, take proportionate action, preserve an audit trail, and provide a fair review process.


---

<!-- Source: USER_JOURNEYS.md -->

# Tuula User Journeys

**Stage:** 1 — Requirements and Product Specification  
**Scope:** End-to-end journeys covering the 25-step Tuula rental lifecycle.

---

## `UJ-01`: Unified Registration, Verification & Role Switching
1. User opens Tuula (Web or Flutter) and registers with email or Ugandan phone number + password.
2. Backend creates `User` + `UserProfile` and sends contact verification OTP/link (storing only hash/reference).
3. User verifies contact channel.
4. User searches properties as a Tenant and later creates an Organisation / Property as a Landlord without registering a second account.
5. User switches workspace context (Tenant vs Landlord/Manager) in the UI; backend enforces scoped permissions per request.

## `UJ-02`: Landlord Property, Unit & Listing Onboarding
1. Landlord (or authorised Agent with a `PropertyManagementGrant`) creates a `Property` (district: Kampala, neighbourhood: e.g. Ntinda/Kiwatule, type: Apartments/Muzigo, amenities).
2. Landlord adds `Unit` records (e.g., `A1`, `A2`, rent in UGX, deposit in UGX, bedrooms/bathrooms).
3. Landlord/Agent drafts a `Listing` for `Unit A1`, uploads photos (EXIF GPS stripped, scanned/validated, stored in public media bucket), and previews the listing card with the advertiser identity panel.
4. Listing passes completeness check and enters `pending_review` or `published` (per moderation policy).
5. Unit `A1` now has one active `published` listing discoverable in public search.

## `UJ-03`: Tenant Discovery, Shortlisting & Enquiry
1. Guest or registered Tenant opens Tuula Discovery, filters by Kampala neighbourhood, max UGX rent, unit type, and bedrooms.
2. Tenant inspects a property card showing photo + advertiser identity panel (name, role: Landlord/Manager/Agent, verification status & what was checked).
3. Tenant opens the listing detail page, reviews unit details and advertiser's public profile, and saves the listing.
4. Tenant logs in (if guest) and sends an enquiry message.
5. Advertiser receives notification, views enquiry in their dashboard, and replies; both parties communicate without exposing restricted personal data.

## `UJ-04`: Fake or Misleading Listing Report & Moderation
1. Tenant spots a suspicious listing (e.g. suspected fake property or already occupied).
2. Tenant clicks **Report listing**, selects `property-does-not-exist` (or another standard code), optionally adds details, and receives a report reference.
3. Backend captures an immutable snapshot of the listing and queues a `ModerationCase`.
4. Trust & Safety Moderator reviews the case, evidence, and listing history; temporarily suspends the listing while requesting proof of authority/availability from the advertiser.
5. Advertiser receives notice (without seeing reporter identity) and submits response/appeal; Moderator records final decision (`Action taken` or `Restore`) and audit event.

## `UJ-05`: Viewing Request & Rental Application
1. Tenant requests a viewing on a published listing for a preferred date/time.
2. Advertiser confirms or proposes a new time; after the visit, advertiser marks the viewing `completed`.
3. Tenant submits a `RentalApplication` for the unit, attaching any required private documents (stored in private object storage).
4. Landlord/Manager reviews the application and documents via short-lived signed URLs, and approves or declines with a recorded reason.

## `UJ-06`: Tenancy Activation & Agreement Management
1. From an approved application (or direct tenant invitation), Landlord/Manager initiates tenancy setup: start/end dates, rent (UGX), frequency, due day, deposit terms, and co-occupants.
2. Backend locks the `Unit` row, verifies no overlapping active tenancy exists, creates the `Tenancy` + `TenancyParty` records, generates initial `RentCharge` schedule, and transitions the unit's active listing to `unavailable`.
3. Landlord attaches or generates an `Agreement` (version 1, clearly marked non-certified until Ugandan legal review); Tenant views and confirms/signs per workflow.

## `UJ-07`: Rent Schedule, Manual Payment Recording & Receipts
1. Tenant views upcoming/due `RentCharge` in their Tenant Portal.
2. Tenant pays Landlord via Cash, Bank, or Mobile Money outside the app (MVP) and provides reference.
3. Landlord/Manager records the payment in Tuula (`Idempotency-Key`, amount in integer UGX, method, reference, date).
4. Backend creates `Payment` + `FinancialEvent` + `FinancialAllocation` (supporting partial payments and advance credit) and issues a numbered ordinary `Receipt` (explicitly labelled as not an EFRIS fiscal receipt).
5. If an error was made, Landlord issues a linked reversal event—never deleting the original payment.

## `UJ-08`: Maintenance Request & Property Expenses
1. Active Tenant submits a `MaintenanceRequest` (plumbing/electrical, urgency, photos).
2. Landlord/Manager/Caretaker triages, assigns a Caretaker or Service Provider, and updates status (`in_progress` -> `completed`).
3. Landlord/Manager records associated `Expense` (amount in UGX, payee, receipt) against the property/unit.

## `UJ-09`: Lease Renewal, Move-Out Inspection & Deposit Settlement
1. Near lease end, Landlord/Tenant either records a renewal (extending term / creating new tenancy period) or initiates move-out.
2. Caretaker/Landlord and Tenant complete a `Move-out Inspection` comparing condition against move-in.
3. Landlord records deposit deductions (with reasons/evidence) or refund events in `DepositRecord`, closes the tenancy, and marks the `Unit` available for a new `Listing`.


---

<!-- Source: UI_UX_GUIDELINES.md -->

# Tuula UI/UX Guidelines

**Canonical Reference:** Design tokens, navigation, layouts, advertiser identity presentation, and screen state requirements for Next.js (Web) and Flutter (Android, iOS, Windows).

---

## 1. Design Tokens (Light & Dark Mode, WCAG 2.1 AA)

- **Canvas / Surface:** Light `#F8F9FA` / `#FFFFFF` / `#F1F4F2`; Dark `#0F1412` / `#171F1C` / `#1F2925`.
- **Borders:** Light `#DCE3DF` / `#B7C4BD`; Dark `#2C3A34` / `#40524A`.
- **Text:** Primary `#121C17` (Dark `#F1F5F3`), Secondary `#4A5952` (Dark `#A9B8B0`), Muted `#6B7A73` (Dark `#7F8F87`).
- **Brand:** Primary `#0E6B4E` (Dark `#2AA87E`), Hover `#0A543D` (Dark `#3BC093`), Accent `#C85A17` (Dark `#E87B35`).
- **Status:** Success `#0D5E43`/`#E6F4EE` (Dark `#6CE0B5`/`#133326`), Warning `#9A5B08`/`#FEF3E2`, Danger `#B42318`/`#FDECEC`, Info `#155EEF`/`#E8F2FC`.
- **Typography:** `Plus Jakarta Sans` (headings/UI), `Inter` (tables/forms), `JetBrains Mono` (receipts, unit codes, tabular UGX figures). Minimum `44x44px` touch targets, `8px` input/button radius, `12px–16px` card radius.
- **Accessibility & Motion:** Respect `prefers-reduced-motion` / `MediaQuery.disableAnimations`, full keyboard tab order, visible `:focus-visible` ring, semantic landmarks.

---

## 2. Navigation & Workspace Switcher (`ADR-001`)

- **Web (Next.js):** Public header (Logo, quick Kampala/UGX search, Saved, List a Property, Auth/Workspace Switcher). Authenticated sidebar scoped by active workspace (Tenant, Landlord/Org, Trust & Safety/Admin).
- **Flutter Mobile:** 5-tab bottom navigation in Tenant mode (`Discover`, `Saved`, `Inbox`, `My Home`, `Account`) and Landlord/Manager mode (`Dashboard`, `Properties`, `Pipeline`, `Operations`, `Account`).
- **Flutter Windows:** Collapsible `240px` left rail + master-detail split panes for Properties/Units, Enquiries, Applications, Rent Ledgers, and Moderation Queues.

---

## 3. Property Discovery & Advertiser Identity Presentation

Every `PropertyListingCard` and Property Detail page must connect property photos to the responsible authorised advertiser (`AdvertiserIdentityStrip`):
- **Allowed public fields:** Avatar, Display Name, Advertiser Type (`Landlord`, `Property Manager`, `Agent`), Verification Status & exact check scope/date (never implying legal ownership guarantee), Active Listings count, Public Profile link, and **Enquire** / **Request Viewing** / **Save** / **Report Listing** actions.
- **Strict privacy:** Never expose private phone numbers, email addresses, identity documents, or home addresses on public cards or detail pages.

---

## 4. Mandatory UI States (All Screens)

Every interactive screen across Web and Flutter must implement:
1. **Loading state:** Skeleton loaders (cards, tables, detail panels) or button spinners.
2. **Empty state:** Clear icon/message + primary next action (e.g., *"Add your first unit"*).
3. **Success state:** Updated UI + non-blocking toast (`aria-live="polite"`).
4. **Error state:** Inline field validation or recoverable banner with Retry + `request_id` correlation reference.
5. **Confirmation dialogs:** Mandatory for sensitive/destructive/financial actions (listing suspension, payment reversal, tenancy termination).
