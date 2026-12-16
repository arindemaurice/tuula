# Tuula Security and Privacy Architecture

**Status:** Security baseline for implementation; not a penetration-test report or compliance certification  
**Risk profile:** Personal information, property addresses, rental agreements, payment and dispute records

## 1. Security objectives

- Prevent one user, landlord, organisation or agent from accessing another party's private information.
- Protect accounts, sessions, identity evidence, agreements and financial records.
- Prevent unauthorised listing changes, fake-property abuse and moderation manipulation.
- Preserve evidence and auditability for sensitive actions.
- Minimise collection and retention of personal data.
- Ensure external payment and messaging integrations cannot silently alter trusted records.

## 2. Threat model

| Asset | Example threat | Required control |
|---|---|---|
| User accounts | Credential stuffing, account takeover | Rate limits, secure password hashing, MFA for privileged users, session revocation |
| Property and tenancy data | Cross-landlord access | Server-side object and organisation scoped authorisation |
| Identity documents | Public or over-broad file access | Private storage, signed short-lived access, least privilege |
| Listings | Fake, copied or unauthorised adverts | Reporting, verification provenance, moderation and audit |
| Financial records | Forged payment status or altered history | Trusted confirmation, append-only events, idempotency and reconciliation |
| Admin tools | Privilege escalation | Separate platform permissions, MFA, audit and restricted admin access |
| Integrations | Spoofed callbacks or malicious provider data | Signature validation, allowlists, schema validation, idempotent processing |
| Availability | SMS/email/search abuse | Rate limits, quotas, bounded queries and abuse monitoring |

## 3. Authentication

- Use Django's established password hashing and account mechanisms.
- Enforce reasonable password policy and breached-password checks when available.
- Verify contact channels without treating contact verification as proof of identity, ownership or legal authority.
- Use secure, HttpOnly, SameSite cookies for browser sessions where the web architecture supports them; use CSRF protection.
- Store native-app refresh credentials in platform secure storage.
- Rotate/revoke sessions and refresh credentials.
- Require MFA for platform administrators; add it to sensitive professional roles as the product matures.
- Avoid logging credentials, tokens, verification codes or reset links.

## 4. Authorisation and tenant isolation

Use deny-by-default permission checks based on actor + action + resource + scope.

- Organisation membership does not automatically grant access to every property in the ecosystem.
- Property grants are explicit, scoped and revocable.
- Agents can only manage listings and enquiries within their authorised scope.
- Caretakers receive operational permissions, not automatic financial or identity-document access.
- Tenants can access their own applications, tenancy records and maintenance requests, plus explicitly shared documents.
- Moderators can access only the cases and data required for their duties.
- Platform super-admin operations are separately protected and audited.

Every endpoint and background job must enforce the same rules. Test ID substitution, nested-resource access, bulk exports, search filters, file URLs and websocket/event channels if introduced.

PostgreSQL Row-Level Security can add defence in depth, but it is not automatically effective when the application connects as the table owner or a role with BYPASSRLS. If adopted, use a restricted runtime role, carefully set/reset tenant context within transactions, and test policies. Django queryset/service-level checks remain mandatory.

## 5. Data classification

| Classification | Examples | Handling |
|---|---|---|
| Public | Published listing details and approved public photos | Public read; moderation and cache controls |
| Internal | Operational metrics, non-sensitive status events | Authenticated staff access |
| Confidential | Contact details, enquiries, application details, rent records | Resource-scoped access; encrypted transport; limited logs |
| Restricted | Identity documents, agreements, dispute evidence, authentication secrets | Private storage, narrow purpose-based access, short-lived downloads, access audit |

Do not collect national ID scans, references or sensitive application data unless a defined product/legal need exists. Record the purpose and retention period.

## 6. File security

- Separate public listing media from private documents.
- Generate storage keys server-side; do not use original filenames as object keys.
- Check actual file content, allowed formats, size and image dimensions.
- Reject executable or unexpected content.
- Scan uploads where an appropriate scanner is available.
- Strip unnecessary image metadata such as GPS EXIF before public display.
- Keep private buckets private; use short-lived signed URLs or an authenticated proxy.
- Audit downloads of restricted documents.
- Define retention and deletion for rejected applications and reports.

## 7. Financial and payment security

- MVP records manually verified payments; it does not hold customer funds.
- A user cannot mark a payment as provider-confirmed by changing a client field.
- Provider callbacks are verified and de-duplicated.
- Financial events are append-only; corrections are linked reversal/adjustment events.
- Payment allocations and rent charges are transactionally consistent.
- Reconcile provider transaction status and settlement records.
- Do not store card PAN/CVV or mobile-money PINs.
- Separate Tuula's ordinary receipt from an official fiscal/EFRIS receipt unless authorised integration is actually delivered.
- Keep payment provider secrets in server-side environment/secret management only.

## 8. API and application protections

- HTTPS only; secure cookies and correct proxy/TLS settings.
- CORS allowlist; CSRF protection for cookie-authenticated browser requests.
- Input validation and explicit writable-field allowlists.
- Output serializers expose only fields needed by that caller.
- Rate-limit login, OTP, password reset, listing creation, report submission, search and expensive exports.
- Bound pagination, file size, search complexity and third-party calls.
- Protect against SQL injection through ORM/parameterised queries; review raw SQL.
- Prevent SSRF if any remote URL fetching is introduced.
- Keep dependencies updated and scan for known vulnerabilities.
- Use security headers and a restrictive Content Security Policy where applicable.
- Separate development/staging/production credentials and data.

## 9. Audit, logging and monitoring

Audit at minimum:
- role/membership/permission changes;
- property ownership or authority changes;
- listing publication, suspension and verification decisions;
- application decisions and tenancy activation/termination;
- payment creation, confirmation, allocation, reversal and refund;
- document access where restricted;
- moderation decisions, appeals and administrator actions.

Audit records should include actor, action, resource, timestamp, request/correlation ID and redacted context. Do not place full identity numbers, tokens, private document contents or payment secrets in logs. Restrict audit-log modification and define retention.

## 10. Privacy lifecycle

Before pilot:
- publish a clear privacy notice and terms;
- identify controller/processor responsibilities and applicable Ugandan obligations;
- document purposes and lawful basis/consent where applicable;
- provide access/correction channels;
- define retention and deletion/anonymisation schedules;
- implement breach detection, escalation and response;
- assess vendor locations, subprocessors and cross-border data handling;
- confirm applicable registration and compliance requirements with qualified local advice.

## 11. Security testing gates

Must pass before pilot:
1. Cross-organisation access tests for every private resource family.
2. Role escalation tests for moderator and platform-admin actions.
3. Mass-assignment and sensitive-field tests.
4. Private file access and expired signed URL tests.
5. Authentication, session revocation and rate-limit tests.
6. Duplicate webhook and payment replay tests.
7. Listing moderation and report evidence access tests.
8. Backup restoration and incident-response rehearsal.
9. Django `check --deploy` against production settings.
10. Dependency and secret scanning.

## 12. Reference standards

- OWASP API Security Top 10: https://owasp.org/www-project-api-security/
- OWASP API1 Broken Object Level Authorization: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/
- PostgreSQL Row Security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Uganda Personal Data Protection Office: https://pdpo.go.ug/

This document is an engineering baseline. It does not certify legal compliance or replace a professional security assessment.
