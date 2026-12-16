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
