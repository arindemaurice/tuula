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
