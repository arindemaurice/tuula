# Tuula Acceptance Criteria

**Stage:** 1 — Requirements and Product Specification  
**Status:** Baseline testable acceptance criteria  
**Traceability:** Each criterion (`AC-###`) maps directly to a User Story (`US-###`) and Functional Requirement (`TU-###`).

---

## 1. Accounts, Identity & Organisations

- **`AC-001` (`US-001`, `TU-001`):** Given a valid email or Ugandan phone number (`+256...` / `07...` normalised to E.164) and strong password, when a user registers, then a single `User` record with a UUID primary key and `UserProfile` is created, password is stored using Django's strong hasher, and duplicate verified email/phone registration is rejected with `409`/validation error.
- **`AC-002` (`US-002`, `TU-001`, `TU-002`):** Given valid credentials, login issues an authenticated session/token; logout revokes the active session/refresh token; password reset invalidates existing refresh tokens; repeated failed logins are rate-limited.
- **`AC-003` (`US-003`, `TU-001`):** Given a verification request for email or phone, the backend stores only a hash/reference of the OTP/token with expiry; raw codes are never logged or returned in API responses; successful verification sets `verified_at` without granting property ownership or authority.
- **`AC-004` (`US-004`, `ADR-001`):** A single authenticated user can hold a tenant relationship on Unit A while owning/managing Property B, and switch active workspace context in UI/API without creating a second account.
- **`AC-005` (`US-005`, `TU-002`, `ADR-007`):** An organisation owner/admin can invite a user by email/phone, assign a role (`manager`, `agent`, `caretaker`), and scope permissions to specific properties; a member without a grant for Property X receives `403` or `404` when attempting to read/modify Property X.
- **`AC-006` (`US-006`, `TU-003`):** Public API responses for profiles or listings never return private phone numbers, email addresses, home addresses, or identity document keys unless the caller has an authorised relationship.

## 2. Properties, Units & Listings

- **`AC-007` (`US-007`, `TU-004`):** Authorised landlord/agent can create a `Property` with required Kampala/Uganda location fields and category; unauthorised users or users outside the organisation receive `403`.
- **`AC-008` (`US-008`, `TU-005`):** A `Property` can contain 1..N `Unit` records with unique `unit_code` per property, integer `rent_amount` (>= 0), integer `deposit_amount` (>= 0), and `currency="UGX"`. Floating-point values are rejected/not used.
- **`AC-009` (`US-009`, `TU-006`, `TU-007`):** A `Listing` belongs to a `Unit` and an authorised `advertiser_party`; at most one `published` listing may exist per unit (enforced by partial unique constraint); invalid status transitions (e.g., `suspended` -> `published` by an advertiser) are rejected with `409`/`400`.
- **`AC-010` (`US-009`, `TU-006`):** Uploaded listing images are validated by content/magic bytes, extension allowlist, size limit, and EXIF GPS metadata is stripped before public serving; files are stored in object storage with server-generated keys.
- **`AC-011` (`US-010`, `TU-002`):** Revoking an agent's `PropertyManagementGrant` immediately prevents them from editing, publishing, or receiving new enquiries for that property.
- **`AC-012` (`US-011`, `TU-007`):** Listings past their `expires_at` or `freshness_due_at` window transition out of active discovery until reconfirmed by an authorised advertiser.

## 3. Property Discovery & Enquiries

- **`AC-013` (`US-012`, `TU-008`):** Unauthenticated `GET /api/v1/listings` returns only `published` listings, supports pagination with bounded page size, and filters accurately by district, neighbourhood, min/max UGX rent, unit type, bedrooms, and amenities.
- **`AC-014` (`US-013`, `TU-008`):** Listing detail payload includes the responsible advertiser's display name, avatar URL (if any), advertiser type (`landlord`, `property_manager`, `agent`), verification badge with exact check description & timestamp, active listing count, and public profile link—without exposing private contact/ID data.
- **`AC-015` (`US-014`, `TU-009`):** Authenticated users can save/unsave a published listing (`(user_id, listing_id)` unique); users cannot read another user's saved listings.
- **`AC-016` (`US-015`, `US-016`, `TU-010`, `TU-011`):** Registered tenant can submit an enquiry on a published listing; only the tenant and authorised property advertiser/manager can read or reply to that enquiry thread.

## 4. Trust & Safety

- **`AC-017` (`US-017`, `TU-012`):** Any user can submit a `ListingReport` with required reason code (including `property-does-not-exist`) and optional details; submission returns a unique report reference and preserves a snapshot of the listing's current title, rent, deposit, description, and advertiser.
- **`AC-018` (`US-018`, `TU-013`, `TU-014`):** Only users with platform moderator permission can access `/api/v1/admin/reports` and evidence; reporter identity is hidden from the advertiser; every moderation action (suspend, reject, remove, restore) creates an immutable `AuditEvent` and `ModerationAction`.
- **`AC-019` (`US-019`, `TU-013`):** Submitting a report does not automatically mark the listing or advertiser as fraudulent; the advertiser can view the non-confidential reason and submit an appeal/response.
- **`AC-020` (`US-020`, `TU-013`):** Verification records store `subject_type`, `check_type`, `result`, `checked_at`, `expires_at`, and `reviewer_id`; expired verifications no longer display as active.

## 5. Viewings & Rental Applications

- **`AC-021` (`US-022`, `US-023`, `TU-010`, `TU-011`):** Tenant can request a viewing for a published listing; authorised advertiser can confirm, reschedule, or decline; duplicate active viewing requests for the same tenant + listing + overlapping time slot are rejected.
- **`AC-022` (`US-024`, `US-025`, `TU-010`, `TU-011`):** Tenant can submit an application with private documents stored in the private bucket; only the applicant and authorised property reviewers can obtain short-lived signed download URLs for those documents; application approval/rejection records actor, timestamp, and reason.

## 6. Tenancies, Agreements & Inspections

- **`AC-023` (`US-026`, `ADR-006`):** Activating a tenancy executes inside a database transaction with row-level locking on the `Unit`; overlapping active tenancy date ranges on the same unit are rejected; activating a tenancy updates unit occupancy and pauses/closes the unit's active listing.
- **`AC-024` (`US-027`):** Uploading or generating a new agreement version increments `version` and preserves all prior versions read-only; agreements without legal review metadata carry an explicit non-certified/draft notice.
- **`AC-025` (`US-028`):** Move-in and move-out inspections record room/asset condition items and private evidence photos scoped strictly to tenancy parties and authorised property staff.

## 7. Rent Schedules, Payments, Receipts & Expenses

- **`AC-026` (`US-030`, `ADR-013`):** Tenancy activation generates integer-UGX `RentCharge` records according to billing frequency and due-day rules.
- **`AC-027` (`US-031`, `ADR-008`, `ADR-013`):** Recording a manual payment requires an `Idempotency-Key`; duplicate submissions with the same key return the original result without double-crediting; partial payments create multiple `FinancialAllocation` rows against a `RentCharge`, and overpayments remain as unapplied credit.
- **`AC-028` (`US-032`, `ADR-013`):** Confirmed `Payment` and `FinancialEvent` rows cannot be `PATCH`ed or `DELETE`d; corrections create a linked reversal/adjustment `FinancialEvent` and recalculate derived balances accurately.
- **`AC-029` (`US-033`, `ADR-008`):** Generated `Receipt` records have a unique sequential receipt number per issuer/organisation, immutable rendered snapshot, and explicit label stating it is a Tuula payment record, not an official URA/EFRIS fiscal receipt.
- **`AC-030` (`US-034`, `ADR-013`):** Expenses record integer UGX amount, category, date, and private receipt evidence scoped to the property's authorised organisation.

## 8. Maintenance, Notifications & Analytics

- **`AC-031` (`US-036`, `US-037`):** Active tenants can submit maintenance requests for their unit; caretakers/managers can update status and assign providers; caretakers cannot access unrelated tenancy financial records.
- **`AC-032` (`US-038`):** Domain events (enquiry, viewing, application decision, rent reminder, payment receipt, maintenance update, moderation decision) create `Notification` records respecting user channel preferences and preventing duplicate sends via idempotency keys.
- **`AC-033` (`US-039`, `TU-002`):** Dashboard summary endpoints compute occupancy, expected/received rent, arrears, and expenses directly from canonical records and enforce strict organisation/property/tenancy scoping (verified by cross-tenant IDOR tests).
