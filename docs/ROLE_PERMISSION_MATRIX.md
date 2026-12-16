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
