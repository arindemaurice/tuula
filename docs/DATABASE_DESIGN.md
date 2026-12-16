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
