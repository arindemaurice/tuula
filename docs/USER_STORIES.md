# Tuula User Stories

**Stage:** 1 — Requirements and Product Specification  
**Status:** Baseline specification  
**Traceability:** Every story has a unique ID (`US-###`), maps to functional requirements (`TU-###` in `PRODUCT_REQUIREMENTS.md`), and is classified as:
- **Confirmed** — Approved for initial MVP/core ecosystem.
- **Proposed** — Planned for core ecosystem; scope/details to be validated during design/pilot.
- **Research** — Requires market, technical, or provider validation before committing.
- **Legal** — Requires Ugandan legal/regulatory review before launch.
- **Deferred** — Explicitly out of scope for initial release.

---

## 1. Accounts, Identity & Organisations (`TU-001`, `TU-002`, `TU-003`)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-001` | Confirmed | Any User | As a person using Tuula, I want to register once using my email or Ugandan phone number and password so that I have one unified identity across all roles. | `TU-001`, `ADR-001` |
| `US-002` | Confirmed | Any User | As a registered user, I want to log in, log out, revoke active sessions, and reset a forgotten password securely so that my account remains protected. | `TU-001`, `TU-002` |
| `US-003` | Confirmed | Any User | As a user, I want to verify my email or phone number via a one-time code/link so that advertisers and tenants can trust my contact channel is reachable. | `TU-001` |
| `US-004` | Confirmed | Any User | As a user who both rents a home and owns/manages properties, I want to switch between tenant, landlord, manager, and agent contexts without creating separate accounts. | `TU-001`, `ADR-001` |
| `US-005` | Confirmed | Landlord / Manager | As a landlord or management company, I want to create an organisation, invite team members (managers, agents, caretakers), and assign property-scoped permissions so that staff only access authorised properties. | `TU-002`, `TU-003`, `ADR-007` |
| `US-006` | Confirmed | Any User | As a user, I want to manage my profile (display name, photo, bio, contact preferences) while keeping my private phone/email hidden until an authorised workflow permits sharing. | `TU-001`, `TU-003` |

---

## 2. Properties, Units & Listings (`TU-004`, `TU-005`, `TU-006`, `TU-007`)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-007` | Confirmed | Landlord / Agent | As a landlord or authorised agent, I want to register a property with its Kampala/Uganda district, neighbourhood, property type (single room, bedsitter, muzigo, apartment, house, hostel, shared, commercial), and amenities so that units can be organised under it. | `TU-004` |
| `US-008` | Confirmed | Landlord / Manager | As a landlord or manager, I want to add one or multiple rentable units under a property (with unit code, bedrooms, bathrooms, floor, rent in UGX, deposit, and frequency) so that each unit's availability and tenancy are tracked separately. | `TU-005`, `ADR-006` |
| `US-009` | Confirmed | Landlord / Agent | As an authorised advertiser, I want to create a listing for an available unit with photos, headline, description, rent, deposit, rules, and availability date, and manage its lifecycle (draft, pending-review, published, paused, unavailable) so that tenants only see accurate offers. | `TU-006`, `TU-007` |
| `US-010` | Confirmed | Landlord | As a landlord, I want to grant or revoke advertising/management authority to a specific agent or manager per property so that unauthorised people cannot list my property. | `TU-002`, `TU-004` |
| `US-011` | Proposed | Advertiser | As an advertiser, I want to confirm listing availability periodically (freshness check) so that stale listings are automatically paused or flagged. | `TU-007` |

---

## 3. Property Discovery & Enquiries (`TU-008`, `TU-009`, `TU-010`, `TU-011`)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-012` | Confirmed | Tenant (Guest or Registered) | As a tenant, I want to search and filter published listings by district/neighbourhood, budget (UGX), property/unit type, bedrooms, amenities, and availability without registering first so that I can quickly find suitable homes. | `TU-008` |
| `US-013` | Confirmed | Tenant | As a tenant, I want to view a property's detail page showing unit details, photos, and the responsible advertiser's identity panel (name, photo, role: landlord/manager/agent, verification status & what was checked, active listings count, public profile link) so that I know who I am dealing with. | `TU-008`, `TU-009` |
| `US-014` | Confirmed | Tenant | As a registered tenant, I want to save/shortlist listings so that I can compare options before requesting a viewing. | `TU-009` |
| `US-015` | Confirmed | Tenant | As a registered tenant, I want to send an enquiry to the authorised advertiser without exposing my private details publicly so that I can ask questions safely. | `TU-010` |
| `US-016` | Confirmed | Landlord / Manager / Agent | As an authorised advertiser, I want to view and reply to enquiries for my listings and track enquiry status so that no prospective tenant is missed. | `TU-011` |

---

## 4. Trust & Safety (`TU-012`, `TU-013`, `TU-014`)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-017` | Confirmed | Any User | As a tenant or user, I want to report a suspicious listing using structured reason codes (including `property-does-not-exist`, `advertiser-not-authorised`, `misleading-rent-or-deposit`, `already-occupied-or-unavailable`, `duplicate-or-copied-listing`, `suspected-payment-fraud`, `fake-or-misleading-photos`, `other-suspicious-activity`) so that moderators can investigate. | `TU-012` |
| `US-018` | Confirmed | Moderator | As a Trust & Safety moderator, I want to review reported listings in a queue with preserved listing snapshots, evidence, and audit history, and take documented actions (request info, temporarily suspend, reject/remove, restore) without exposing the reporter's identity. | `TU-013`, `TU-014` |
| `US-019` | Confirmed | Advertiser | As an advertiser whose listing was moderated, I want to view the reason, submit a response/evidence, and appeal the decision so that mistakes or false reports can be corrected fairly. | `TU-013` |
| `US-020` | Confirmed | Moderator / Admin | As a moderator or admin, I want to record identity, authority, and property verification checks with explicit scope, checked date, and expiry date so that verification badges accurately communicate what was checked. | `TU-013`, `TU-014` |
| `US-021` | Research | Moderator | As a moderator, I want automated duplicate-photo and suspicious-listing signals to prioritise my review queue (never auto-banning users) so that scam patterns are caught faster. | `TU-013` |

---

## 5. Viewings & Rental Applications (`TU-010`, `TU-011`)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-022` | Confirmed | Tenant | As a tenant, I want to request, reschedule, or cancel a property viewing appointment with proposed date/time so that I can inspect the unit in person. | `TU-010` |
| `US-023` | Confirmed | Landlord / Manager / Agent | As an authorised advertiser, I want to confirm, reschedule, decline, or mark a viewing as completed so that viewing schedules stay accurate without double-booking. | `TU-011` |
| `US-024` | Confirmed | Tenant | As a tenant, I want to submit a rental application for a unit (with household/occupant details and required documents stored privately) and withdraw it if needed. | `TU-010` |
| `US-025` | Confirmed | Landlord / Manager | As an authorised landlord or manager, I want to review rental applications, inspect permitted documents, and approve or reject with a recorded reason so that tenant selection is fair and auditable. | `TU-011`, `TU-014` |

---

## 6. Tenancies, Agreements & Inspections (Lifecycle Steps 13–14, 20–21)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-026` | Confirmed | Landlord / Manager | As a landlord or manager, I want to create and activate a tenancy linked to an approved application/unit with start/end dates, rent (UGX), frequency, due day, deposit terms, and tenant/occupant parties, while preventing overlapping active tenancies on the same unit. | `ADR-006` |
| `US-027` | Legal | Landlord / Tenant | As a landlord and tenant, I want to attach, version, and access tenancy agreements (clearly marked as draft/user-supplied unless legally reviewed) so that both parties have a preserved record of agreed terms. | `ADR-006` |
| `US-028` | Proposed | Landlord / Caretaker / Tenant | As a landlord, caretaker, or tenant, I want to record move-in and move-out inspections (room/asset conditions, meter readings, photos) so that deposit deductions at move-out are evidence-based. | `TU-014` |
| `US-029` | Proposed | Landlord / Tenant | As a landlord or tenant, I want to initiate and record a lease renewal or termination so that unit availability and rent schedules update cleanly. | `ADR-006` |

---

## 7. Rent Schedules, Payments, Receipts & Expenses (Lifecycle Steps 15–17, 19)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-030` | Confirmed | Landlord / Manager | As a landlord or manager, I want rent charges to be generated from the tenancy schedule in integer UGX so that upcoming and overdue obligations are clear. | `ADR-013` |
| `US-031` | Confirmed | Landlord / Manager | As a landlord or manager, I want to manually record cash, bank, or mobile-money payments (with reference, date, method, and idempotency) and allocate them to rent charges—supporting partial payments and advance credit—so that balances and arrears are accurate. | `ADR-008`, `ADR-013` |
| `US-032` | Confirmed | Landlord / Manager | As a landlord or manager, I want to reverse or adjust an erroneous payment record via a linked reversal event (never deleting financial history) so that auditability is preserved. | `ADR-013` |
| `US-033` | Confirmed | Tenant / Landlord | As a tenant or landlord, I want to view and download an ordinary Tuula payment receipt (clearly distinguished from an official URA/EFRIS fiscal receipt) for confirmed payments. | `ADR-008`, `ADR-013` |
| `US-034` | Proposed | Landlord / Manager | As a landlord or manager, I want to record property expenses (category, amount in UGX, date, payee, receipt) so that net property performance can be tracked. | `ADR-013` |
| `US-035` | Research / Legal | Tenant / Landlord | As a tenant or landlord, I want direct MTN Mobile Money and Airtel Money payment initiation and webhook reconciliation once provider contracts and regulatory approvals are in place. | `ADR-008` |

---

## 8. Maintenance, Notifications & Analytics (Lifecycle Steps 18, 24–25)

| ID | Classification | Role | User Story | Traceability |
|---|---|---|---|---|
| `US-036` | Confirmed | Tenant | As a tenant, I want to submit a maintenance request with category, urgency, description, and photos, and track its status updates until completion. | `TU-014` |
| `US-037` | Confirmed | Landlord / Manager / Caretaker | As a landlord or manager, I want to assign maintenance requests to staff or service providers, record updates and costs, and mark them completed. | `TU-014` |
| `US-038` | Confirmed | Any User | As a user, I want to receive in-app notifications (and configured email/SMS notifications) for enquiries, viewings, applications, rent reminders, payment confirmations, maintenance, and moderation outcomes, and manage my notification preferences. | `TU-010`, `TU-011` |
| `US-039` | Confirmed | Landlord / Manager / Tenant / Admin | As an authorised user, I want a role-appropriate dashboard (occupancy, vacancies, rent expected vs received, arrears, expenses for landlords/managers; current tenancy, rent status, payments, maintenance for tenants; moderation/verification/system health for admins) scoped strictly to my permitted data. | `TU-002` |

---

## 9. Deferred Features (Explicitly Out of Initial Release)

| ID | Classification | Feature | Reason for Deferral |
|---|---|---|---|
| `US-040` | Deferred | AI-powered tenant scoring or automated property recommendations | Avoid unvalidated/biased scoring; establish core workflows first (`README.md`). |
| `US-041` | Deferred | Public tenant blacklists or unverified reputation scores | High privacy, defamation, and fairness risk (`PRODUCT_REQUIREMENTS.md`). |
| `US-042` | Deferred | Automated URA/EFRIS fiscal receipt issuance | Requires official URA/EFRIS integration and legal/tax validation (`MASTER_ROADMAP.md` §15.3). |
| `US-043` | Deferred | Automated agent commission payouts / escrow | Requires payment custody licensing and provider contracts (`ADR-008`). |
| `US-044` | Deferred | Promoted listings / paid SaaS subscriptions | Monetisation deferred until marketplace and trust workflows are validated. |
