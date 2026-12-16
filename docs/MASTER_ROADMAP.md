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
