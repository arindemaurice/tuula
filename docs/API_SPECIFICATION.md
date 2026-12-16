# Tuula API Specification

**Status:** API contract conventions; endpoint inventory is an implementation plan  
**Base path:** `/api/v1/`  
**Transport:** HTTPS + JSON REST  
**Source of truth:** Django REST Framework and generated OpenAPI schema

## 1. API principles

- The API is the only supported application boundary for website, Android, iOS and Windows clients.
- Clients never connect directly to PostgreSQL or use privileged storage credentials.
- All protected endpoints authenticate the caller and authorise the specific action on the specific resource.
- Use UUIDs for externally visible resource identifiers, but remember that unguessable IDs do not replace authorisation.
- Use explicit serializers and writable-field allowlists. Never mass-assign arbitrary client fields.
- Keep business rules in backend services/domain operations, not in UI code or serializers alone.
- Publish and version an OpenAPI document; breaking contract changes require a versioning/deprecation plan.

## 2. Authentication and sessions

The same Django user identity serves every client.

- Website: prefer secure, HttpOnly, SameSite cookies through a server-side session/BFF approach where practical; protect state-changing requests against CSRF.
- Native clients: short-lived access credentials and refresh credentials stored only in Android Keystore/iOS Keychain-backed secure storage.
- Rotate refresh credentials and support revocation on logout, password reset, account compromise and administrator action.
- Contact verification is separate from authentication and does not prove property ownership or legal authority.
- Add MFA for platform administrators and consider it for professional accounts.
- Rate-limit login, verification, password reset and invitation endpoints.
- Do not put access or refresh tokens in URLs, analytics, crash reports or application logs.

The final authentication library and exact cookie/JWT implementation are a pre-implementation decision; avoid running two independent user directories (for example, Django users plus a separate Supabase Auth identity) without a deliberate federation design.

## 3. API conventions

### Request and response
- JSON request bodies and JSON responses, except explicitly documented uploads/downloads.
- ISO 8601 timestamps in UTC.
- Explicit currency code and integer amount for money.
- Stable machine-readable status and error codes.
- Do not expose internal stack traces, database errors or private model fields.

### Pagination and filtering
- Paginate every collection endpoint.
- Enforce a maximum page size.
- Allowlist sortable and filterable fields.
- Bound search length and complexity; rate-limit expensive searches.
- Use cursor pagination for high-volume activity feeds if required.

### Error envelope

```json
{
  "error": {
    "code": "permission_denied",
    "message": "You do not have permission to perform this action.",
    "details": {},
    "request_id": "correlation-id"
  }
}
```

Validation errors may include field-level details. Never reveal whether a private record exists when doing so would leak information; use a consistent not-found/forbidden policy appropriate to the endpoint.

## 4. Initial endpoint groups

| Group | Example endpoints | Access |
|---|---|---|
| Identity | POST /auth/register, POST /auth/login, POST /auth/logout, GET /me | Public/authenticated |
| Organisations | GET/POST /organisations, GET/PATCH /organisations/{id} | Member-scoped |
| Memberships | POST /organisations/{id}/invitations, GET /organisations/{id}/members | Owner/admin scoped |
| Properties | GET/POST /properties, GET/PATCH /properties/{id} | Public read only where published; scoped writes |
| Units | GET/POST /properties/{id}/units, PATCH /units/{id} | Property scoped |
| Listings | GET /listings, POST /listings, PATCH /listings/{id}, POST /listings/{id}/publish | Public read for published; advertiser/moderator writes |
| Saved listings | GET/POST/DELETE /me/saved-listings | Owner only |
| Enquiries | POST /listings/{id}/enquiries, GET /enquiries/{id} | Tenant and authorised advertiser |
| Viewings | POST /enquiries/{id}/viewings, PATCH /viewings/{id} | Participants and authorised manager |
| Applications | POST /listings/{id}/applications, GET /applications/{id} | Applicant and authorised reviewer |
| Tenancies | POST /applications/{id}/accept, GET /tenancies/{id} | Authorised parties |
| Finance | GET /tenancies/{id}/charges, POST /tenancies/{id}/payments/manual | Explicit finance permissions |
| Maintenance | POST /tenancies/{id}/maintenance, PATCH /maintenance/{id} | Tenant and assigned staff |
| Reports | POST /listings/{id}/reports, GET /admin/reports | Reporter; moderator-only queue |
| Health | GET /health/live, GET /health/ready | Operational |

This is a logical endpoint inventory, not a guarantee that all endpoints ship in Stage 1. Public listing search is the first public API; finance and tenancy routes arrive in later stages.

## 5. Authorisation contract

For every endpoint, define:
- required authentication state;
- allowed role/permission;
- organisation/property scope;
- resource ownership or participation rule;
- permitted fields for the operation;
- allowed state transitions;
- audit requirements.

Example: `PATCH /properties/{id}` must load the property through a queryset scoped to the actor's current permitted organisation/property relationships, then check the requested action. Checking only that the user is logged in or that the ID is a UUID is insufficient.

Test horizontal access (one landlord accessing another landlord's property), vertical access (ordinary user invoking moderator functions), property-scope access (agent assigned to one property accessing another) and field-level access (changing ownership, verification or financial status through mass assignment).

## 6. State transitions

- Listing publication, suspension and unpublishing are explicit commands, not arbitrary status edits.
- Application acceptance/decline records actor, reason and timestamp.
- Tenancy activation checks unit availability and approved terms transactionally.
- Payment confirmation is not a generic client-editable status. It requires a trusted manual workflow or verified provider event.
- Moderation actions and appeals are separately auditable.
- Invalid transitions return a stable conflict/validation error.

## 7. Idempotency and concurrency

Use idempotency keys for retryable create/command operations where duplicate effects would be harmful. Scope the key to actor and operation, persist the request/result association, and reject reuse with a different payload.

For provider webhooks:
1. Verify provider authenticity/signature.
2. Persist provider event ID under a unique constraint.
3. Return success for already-processed duplicate events.
4. Process state changes inside a transaction.
5. Reconcile uncertain outcomes using provider status APIs.
6. Record failures for retry and manual review.

Use database transactions and row-level locking or equivalent concurrency control for tenancy activation, payment allocation and other contested state changes.

## 8. Upload and download API

- Upload to a controlled endpoint or issue a short-lived signed upload URL after authorisation.
- Enforce size, extension allowlist, content-type sniffing and malware scanning where available.
- Generate storage object keys server-side.
- Private downloads require fresh authorisation and short-lived signed URLs.
- Never serve identity documents or tenancy agreements from a public bucket.
- Do not trust user-supplied remote image URLs without SSRF-safe validation and controlled fetching.

## 9. API documentation and testing

- Generate OpenAPI from implemented serializers/views.
- Keep examples free of real personal data.
- Add contract tests for response shape and permission outcomes.
- Add API tests for pagination, filters, validation, idempotency, concurrency and rate limits.
- Maintain an endpoint inventory and remove/deprecate old routes deliberately.
- Document webhook contracts and provider sandbox/production differences.

## 10. Security references

- OWASP API Security Top 10: https://owasp.org/www-project-api-security/
- Broken Object Level Authorization: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/
