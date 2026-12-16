# Tuula Screen Inventory & State Specifications

**Stage:** 2 — Complete UI/UX Design  
**Scope:** Every screen across Web (Next.js) and Flutter (Android, iOS, Windows) with explicit **Loading**, **Empty**, **Success**, and **Error** states.

---

## 1. Authentication, Onboarding & Profile Screens

| Screen | Key Elements | Loading / Empty / Success / Error States |
|---|---|---|
| **Registration** (`/register`) | Email or Ugandan phone (`+256`), password strength meter, terms/privacy notice. | Loading: submit spinner; Empty: N/A; Success: redirect to contact verification; Error: inline validation + rate-limit countdown. |
| **Login** (`/login`) | Email/phone + password, "Remember device" (native secure storage), forgot password link. | Loading: disabled form + spinner; Success: redirect to last workspace; Error: generic credential error (no user enumeration) + lockout notice. |
| **Password Recovery** (`/forgot-password`, `/reset-password`) | Request OTP/link -> verify -> set new password (revokes old sessions). | Loading: spinner; Success: confirmation banner (same message whether account exists or not); Error: expired/invalid token recovery link. |
| **Contact Verification** | 6-digit OTP input + resend timer. | Loading: verifying state; Success: verified badge; Error: invalid/expired code + remaining attempts. |
| **Profile & Security** (`/account/profile`) | Display name, avatar upload, contact channels, active sessions list (revoke button), workspace switcher. | Loading: profile skeleton; Empty: "No other active sessions"; Success: toast on save/revoke; Error: upload/validation banner. |

---

## 2. Public Discovery, Property Detail & Advertiser Profile

| Screen | Key Elements | Loading / Empty / Success / Error States |
|---|---|---|
| **Property Discovery & Search** (`/`, `/search`) | Kampala district/neighbourhood selector, UGX min/max rent, category (`Single Room`, `Bedsitter`, `Muzigo`, `Apartment`, `House`, `Hostel`, `Shared`, `Commercial`), bedrooms, amenities, sort, pagination, `PropertyListingCard` grid. | Loading: 6–9 card skeletons; Empty: *"No matching homes in [Area]"* + clear filters CTA; Success: results count + grid; Error: retry banner preserving filter state. |
| **Property Detail Page** (`/listings/[id]`) | Photo gallery (EXIF-stripped), rent/deposit/frequency in UGX, unit specs, amenities, house rules, neighbourhood map/area, **Advertiser Identity Panel** (avatar, display name, role: Landlord/Property Manager/Agent, verification badge + exact check details & date, active listings count, response rate/info, public profile link, **Enquire** / **Request Viewing** / **Save** / **Report Listing** actions). Never exposes private phone/ID/home address. | Loading: gallery + detail skeleton; Empty: N/A; Success: full detail + interactive actions; Error: `404` unavailable listing state with link back to search. |
| **Advertiser Public Profile** (`/advertisers/[id]`) | Display name, avatar, organisation/role type, verification provenance panel (exact checks performed & timestamps), response summary, active published listings grid. | Loading: profile + grid skeleton; Empty: *"No active listings right now"*; Success: profile + listings; Error: retry/not-found state. |
| **Saved Listings** (`/saved`) | Shortlisted cards with availability status indicator (flags if a saved listing became `unavailable`). | Loading: card skeletons; Empty: *"No saved properties yet — Explore Kampala listings"*; Success: grid + remove toast; Error: retry banner. |

---

## 3. Landlord, Manager & Agent Portfolio Screens

| Screen | Key Elements | Loading / Empty / Success / Error States |
|---|---|---|
| **Landlord / Manager Dashboard** (`/workspace/dashboard`) | KPI cards (Occupancy %, Vacant Units, Expected Rent UGX, Received Rent UGX, Arrears UGX, Open Maintenance), recent enquiries/applications, overdue rent list, quick actions. | Loading: KPI + list skeletons; Empty: onboarding checklist (*"Add your first property"*); Success: live scoped figures; Error: scoped error banner with retry. |
| **Agent Dashboard** (`/workspace/agent`) | Assigned properties, active authorised listings, enquiry pipeline, upcoming viewings, authority status per property. | Loading: skeletons; Empty: *"No properties assigned yet"*; Success: live pipeline; Error: retry banner. |
| **Properties & Units** (`/workspace/properties`, `/workspace/properties/[id]`) | Property list -> Property detail -> Units table (`unit_code`, type, rent UGX, occupancy badge), Team/Authority Grants tab (invite manager/agent/caretaker, set property scope). | Loading: table skeletons; Empty: *"Add your first property / unit"*; Success: saved toast + updated list; Error: permission (`403`) or validation banner. |
| **Listing Editor & Publication** (`/workspace/listings/new`, `[id]/edit`) | Unit selector, headline, description, UGX rent/deposit, availability date, photo uploader with reorder & cover selection, live preview of `PropertyListingCard` + Advertiser Identity Panel, explicit state buttons (`Save Draft`, `Submit for Review` / `Publish`, `Pause`, `Mark Unavailable`). | Loading: form skeleton / upload progress bars; Empty: N/A; Success: status badge update + toast; Error: duplicate active listing warning or image validation error. |

---

## 4. Enquiries, Viewings, Applications & Trust/Safety

| Screen | Key Elements | Loading / Empty / Success / Error States |
|---|---|---|
| **Enquiries Inbox & Thread** (`/workspace/enquiries`, `/tenant/enquiries`) | Filterable list of threads -> message timeline, listing summary header, quick "Request Viewing" / "Apply" action. | Loading: thread list + message skeletons; Empty: *"No enquiries yet"*; Success: instant message append + read receipt; Error: failed-to-send retry button. |
| **Viewing Bookings** (`/workspace/viewings`, `/tenant/viewings`) | Calendar/list of requested, confirmed, rescheduled, completed, cancelled viewings with action buttons. | Loading: list skeletons; Empty: *"No scheduled viewings"*; Success: status update toast; Error: overlapping slot conflict message. |
| **Rental Applications** (`/workspace/applications`, `/tenant/applications`) | Application form (occupants, move-in date, private doc upload) & Landlord Review view (private docs via short-lived signed URLs, Approve/Reject with reason + confirmation modal). | Loading: form/review skeleton; Empty: *"No applications submitted"*; Success: status timeline update; Error: signed URL expired refresh button / validation error. |
| **Report Listing Modal** | Reason radio list (`property-does-not-exist`, `advertiser-not-authorised`, `misleading-rent-or-deposit`, `already-occupied-or-unavailable`, `duplicate-or-copied-listing`, `suspected-payment-fraud`, `fake-or-misleading-photos`, `other-suspicious-activity`), optional details, privacy warning (no passwords/PINs). | Loading: submit spinner; Success: unique report reference confirmation; Error: rate-limit or submission retry. |
| **Trust & Safety Moderation Queue** (`/admin/moderation`) | Filterable queue by severity/reason/status -> Case Detail (immutable listing snapshot, reporter-redacted evidence, advertiser response/appeal, action controls: Request Info, Suspend, Reject/Remove, Restore with mandatory rationale). | Loading: queue + detail skeleton; Empty: *"Queue clear"*; Success: audit-logged decision toast; Error: `403` restricted / conflict error. |

---

## 5. Tenancies, Finance, Maintenance, Notifications & Admin

| Screen | Key Elements | Loading / Empty / Success / Error States |
|---|---|---|
| **Tenant Dashboard & My Tenancy** (`/tenant/tenancy`) | Active unit summary, lease dates, agreement versions (with draft/non-legal-review notice if applicable), rent balance summary, upcoming due date, quick Pay/Maintenance buttons. | Loading: dashboard skeleton; Empty: *"No active tenancy — Browse listings"*; Success: live tenancy card; Error: retry banner. |
| **Tenancy Setup & Management** (`/workspace/tenancies`) | Activate tenancy (unit lock check, start/end, UGX rent/deposit, frequency, due day, occupants), Agreements tab (versioned upload), Inspections tab (move-in/move-out checklist + photos), Renewal/Move-out modal. | Loading: table/detail skeleton; Empty: *"No tenancies yet"*; Success: tenancy activated + schedule generated; Error: overlapping tenancy date conflict alert. |
| **Rent Ledger, Payments & Receipts** (`/workspace/finance`, `/tenant/payments`) | Rent charges table, balance/arrears summary (integer UGX), **Record Manual Payment** modal (amount, method: Cash/Bank/MoMo, reference, date, idempotency protection), **Reverse Payment** confirmation modal (linked reversal event), **Ordinary Receipt** viewer/PDF (explicit non-EFRIS label). | Loading: ledger skeleton; Empty: *"No rent charges or payments recorded"*; Success: updated balance + receipt link; Error: duplicate idempotency/validation error. |
| **Property Expenses** (`/workspace/expenses`) | Expense log (category, UGX amount, date, payee, private receipt), property filter. | Loading: table skeleton; Empty: *"No expenses recorded"*; Success: saved toast; Error: validation banner. |
| **Maintenance Requests** (`/workspace/maintenance`, `/tenant/maintenance`) | Submit form (category, urgency, description, photos) -> Ticket detail (status timeline, comments, assignee/service provider, completion record). | Loading: list/detail skeleton; Empty: *"No maintenance requests"*; Success: status update toast; Error: upload/permission error. |
| **Notifications Center** (`/notifications`) | Chronological feed (unread filter, mark all read) + Preferences drawer (in-app, email, SMS toggles per category). | Loading: feed skeleton; Empty: *"You're all caught up"*; Success: marked-read state; Error: retry banner. |
| **Platform Admin Console** (`/admin`) | User & Organisation management, Verification review queue (identity/authority/property checks with expiry), Audit event explorer, System health status. | Loading: table skeleton; Empty: *"No pending reviews"*; Success: action confirmation + audit ID; Error: `403`/MFA-required prompt. |
