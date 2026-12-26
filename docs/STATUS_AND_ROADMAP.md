# Tuula — Status And Roadmap

> Consolidated documentation. Merged from: EXECUTION_STATUS.md, MISSING_FEATURES_ANALYSIS.md, KNOWN_ISSUES.md, RELEASE_NOTES.md, WORK_LOG.md


---

<!-- Source: EXECUTION_STATUS.md -->

# Tuula Execution Status

## Development Stage Tracker

| Stage | Name | Status |
|---|---|---|
| 00 | Repository audit and documentation consolidation | PASSED |
| 01 | Product requirements and acceptance criteria | PASSED |
| 02 | UI/UX and design system | PASSED |
| 03 | Database and data integrity | PASSED |
| 04 | Backend and API foundation | PASSED |
| 05 | Security foundation | PASSED |
| 06 | Account and identity | PASSED |
| 07 | Property and listing management | PASSED |
| 08 | Property discovery and enquiries | PASSED |
| 09 | Tuula Trust & Safety | PASSED |
| 10 | Viewings and rental applications | PASSED |
| 11 | Tenancy and agreements | PASSED |
| 12 | Rent and financial management | PASSED |
| 13 | Maintenance and property operations | PASSED |
| 14 | Notifications and communication | PASSED |
| 15 | Analytics and administration | PASSED |
| 16 | Flutter Android, iOS and Windows applications | PASSED WITH DOCUMENTED EXCEPTIONS |
| 17 | Integration, performance and accessibility | PASSED WITH DOCUMENTED EXCEPTIONS |
| 18 | Full cybersecurity and quality audit | PASSED |
| 19 | Deployment and production readiness | PASSED WITH DOCUMENTED EXCEPTIONS |
| 20 | Pilot and production operations | NOT STARTED |

---

## Current Session State

- **Current stage:** 20 — Pilot and production operations (Next)
- **Current task:** Complete UI/UX redesign delivered with official Tuula brand logo, light/dark themes, varied Kampala property photography, runtime `/api/media/` proxy, sidebar workspaces (`/business`, `/tenant`, `/admin`), and refreshed desktop/mobile screenshots (`360px–1440px` zero-overflow verified).
- **Completed tasks:**
  - All backend APIs (`30/30` pytest passing, `0` OpenAPI errors, `pip check` clean), including Central Admin endpoints, direct `POST /api/v1/tenancies/`, `?mine=1`, renewed tenancy overlap check, and strict `SECRET_KEY` + `is_relative_to` + `maintenance.manage` enforcement.
  - Website (`web/`, Next.js 16.5.2 + HttpOnly BFF cookies + `/api/media/[...path]` runtime proxy, `16` routes built + `/api/media`, `0` TypeScript errors, complete Light `#F7F9FC` & Dark `#0B1220` themes, official vector `TuulaLogo`, reusable `WorkspaceShell`, `TrustBadge`, `MiniAreaChart`, and `ModalDrawer` primitives).
  - Flutter (`mobile/`, all 5 screens implemented, `flutter test` `1/1` passed; iOS signing requires macOS/Xcode).
  - Local SQLite and Neon staging PostgreSQL 16 (`cool-frost-37836692`): seeded with 4 verified trial accounts (`admin`, `landlord`, `agent`, `tenant`), 7 authentic Kampala photos (`backend/apps/common/seed_images/`, unique cover photos per listing), 3 properties, 5 units, 3+ published listings, approved application (`K-102`), vacant unit (`B-202`), and active tenancy with pending rent charge (`N-201`). Credentials stored ONLY in gitignored local `passwords.md`.
- **Failed tests:** None
- **Open issues:** GitHub `#20` (`STORAGE_BACKEND=s3`), `#21` (pre-pilot E2E/load/iOS/legal gates), plus local `ENV-001`–`ENV-003`
- **Security findings:** `SEC-001`, `SEC-003`–`SEC-012` Resolved; `SEC-002` Info only.
- **Last verified commit:** `a037996` (`main`, updated on next commits)
- **Last successful test:** `pytest` (`30/30`), `tsc --noEmit` (`0` errors), `next build` (`16/16` routes), headless Chrome responsive overflow audit (`360/390/430/768/1024/1440px` ALL OK across `/`, `/listings/[id]`, `/business`, `/tenant`, `/admin`).
- **Exact next task:** Deploy Django API + Next.js Web to staging/production hosting with `DATABASE_URL` and S3 object storage, then launch Kampala pilot.


---

<!-- Source: MISSING_FEATURES_ANALYSIS.md -->

# Tuula — Missing Features & Gap Analysis

> **Audit date:** December 2026  
> **Baseline:** `main` branch (`backend/` Django REST + PostgreSQL, `web/` Next.js 16 + TypeScript, `mobile/` Flutter)  
> **Compared against:** [Master Product Roadmap](MASTER_ROADMAP.md), [Product Requirements](PRODUCT_REQUIREMENTS.md), [Execution Status](EXECUTION_STATUS.md), and [Known Issues](KNOWN_ISSUES.md)

This document maps what is **actually implemented in code today** against what is required for a dependable Kampala pilot, a competitive public marketplace, full cross-platform parity, and long-term monetisation across East Africa.

---

## Executive Summary & Completion Scorecard

Tuula has a **strong, tested core web + API rental loop** (authentication with HttpOnly BFF cookies, multi-role RBAC, property/unit/listing management, public Kampala discovery, enquiries/viewings/applications, tenancy activation with overlap protection, append-only UGX integer rent ledger, manual payments & reversals, basic maintenance tickets, reporting/moderation, and Central Admin governance).

However, several **pilot blockers**, **core product depth gaps**, **cross-platform Flutter gaps**, and **ecosystem features** remain unbuilt.

| Layer | Estimated Completeness | Current Reality | Primary Remaining Gaps |
|---|---:|---|---|
| **Backend API (`backend/`)** | ~75% (MVP) / ~45% (Roadmap) | 8 modular apps, `30/30` pytest passing, OpenAPI schema, append-only UGX ledger | Outbound email/SMS delivery, S3 private downloads, Celery/cron jobs, Mobile Money/webhooks, PDF receipts/exports, fraud detection |
| **Web Portal (`web/`)** | ~75% (MVP) / ~50% (Roadmap) | 16 App Router pages, separated `/tenant`, `/business`, and `/admin` workspaces, responsive 360px–1440px | Interactive map, saved searches, listing comparison, full edit/delete CRUD, rich maintenance/inspection UI, live chat, SEO OG tags |
| **Flutter Mobile & Desktop (`mobile/`)** | ~20% | Read-only tenant preview (5 screens, `login/logout`, listings, saved, enquiries, tenancies) | Registration, mutations (apply/enquire/save/report/maintain), photo galleries, rent balance/receipts, landlord/agent/Windows workflows, iOS signing |
| **Infra, Compliance & Ops** | ~55% | Render blueprint + Neon PostgreSQL staging, security hardening (`SEC-001`–`SEC-012` resolved) | Persistent S3 (`#20`), Playwright E2E, load testing, PDPO privacy/DSAR flows, Uganda Landlord & Tenant Act legal review, URA EFRIS roadmap (`#21`) |

---

## P0 — Pilot & Production Launch Blockers

These items **must** be completed before onboarding real Kampala landlords and tenants.

### 1. Outbound Email & SMS Delivery Not Wired
- **Evidence:** In `backend/apps/accounts/views.py`, `ContactVerificationRequestView` (line 138) and `PasswordResetRequestView` generate and hash 6-digit OTP codes, with the comment *"Raw code is never returned or logged in production; delivered via configured channel adapter"* — but **no email or SMS adapter is wired**.
- **Impact:** Real users cannot verify phone numbers/emails or reset forgotten passwords.
- **What's needed:** Integrate SMTP/Resend/SendGrid for email and an East Africa SMS provider (e.g., Africa's Talking) for `+256` OTPs and urgent notifications, plus delivery status tracking and retry logic.

### 2. Persistent Object Storage & S3 Presigned Downloads (`Issue #20`)
- **Evidence:** `render.yaml` (lines 45–46) sets `STORAGE_BACKEND: local`, which writes uploads to Render's ephemeral disk (wiped on redeploy). Even when switched to `STORAGE_BACKEND=s3`, `backend/apps/common/storage.py` only implements S3 **uploads** (`_store_bytes`); `AgreementDownloadView` (`backend/apps/tenancies/views.py` line 224) and `ApplicationDocumentDownloadView` still read directly from local `PRIVATE_MEDIA_ROOT` on disk.
- **Impact:** User-uploaded listing photos, tenancy agreements, and application documents will break or vanish on redeploy or after enabling S3.
- **What's needed:** Provision S3-compatible storage (Cloudflare R2 / AWS S3 / Backblaze B2) with separate public and private buckets, add S3 presigned URL generation for private downloads, and update `web/src/lib/api.ts` (`mediaUrl()`) to handle runtime/CDN base URLs instead of baking `NEXT_PUBLIC_API_BASE_URL` at build time.

### 3. Background Jobs & Automated Scheduling (No Celery/Redis/Cron)
- **Evidence:** `backend/tuula_config/settings.py` has no Celery/worker configuration, and `backend/apps/common/management/commands/` contains only `seed_demo.py`.
- **Impact:** Critical recurring lifecycle operations do not run automatically:
  - Monthly `RentCharge` schedule generation for active/renewed tenancies.
  - Automatic `pending` → `overdue` rent status transitions after `due_date`.
  - Automated upcoming/overdue rent and approaching lease-expiry reminders.
  - 14-day listing availability freshness decay (flagging stale listings as needing confirmation).
- **What's needed:** Add scheduled management commands + cron (or Redis + Celery when volume warrants) with idempotent execution and audit logging.

### 4. Pre-Pilot Release, Legal & Compliance Gates (`Issue #21`)
- **Evidence:** Tracked in GitHub Issue `#21` and `docs/KNOWN_ISSUES.md` (`REL-001`). Agreement uploads are always flagged `is_legally_reviewed_template=False` (`backend/apps/tenancies/views.py` line 209), and receipts carry the non-fiscal disclaimer (`backend/apps/finance/models.py` line 173).
- **What's needed:**
  - Automated **Playwright E2E** suite covering public discovery, auth, applications, tenancy activation, rent payments, and moderation.
  - **Load/stress testing** and DB backup/restore drill against PostgreSQL.
  - **Uganda Landlord and Tenant Act 2022** legal review of agreement templates, advance-rent limits, security-deposit caps (one month / one-twelfth annual), and deduction rules.
  - **Uganda Data Protection and Privacy Act 2019 (PDPO)** compliance: privacy policy, terms of service, explicit consent records, data-subject access/correction/export (DSAR) workflow, account deletion/retention policy, and PDPO registration assessment.
  - **URA EFRIS** compliance clarity & roadmap investigation for eligible landlords.

---

## P1 — High-Impact Core Product & Financial Gaps

These features are explicitly outlined in the roadmap and strongly affect usability, trust, and landlord/tenant retention.

### 5. Online & Mobile Money Payments
- **Evidence:** `PaymentAttempt` and `ProviderWebhookEvent` models exist in `backend/apps/finance/models.py` (lines 37–58, 145–159), **but zero API endpoints or payment provider adapters exist** in `backend/apps/finance/urls.py`.
- **What's needed:** Integrate **MTN Mobile Money** and **Airtel Money** (directly or via a licensed aggregator such as Pesapal/Flutterwave/Yo! Payments) with payment initiation, signed webhook verification, transaction status polling, idempotency, timeout/failure handling, and automated reconciliation.

### 6. Printable / PDF Receipts & Financial Exports
- **Evidence:** `Receipt` numbers are returned on `PaymentSerializer`, but there is no receipt detail/PDF endpoint and no CSV/Excel export endpoint anywhere in `backend/apps/finance/urls.py` or `backend/apps/operations/ops_views.py`.
- **What's needed:** Downloadable ordinary Tuula PDF receipts (with reference, tenant, landlord, unit, method, balance, recorded-by, and explicit non-EFRIS notice), plus CSV/PDF exports for rent ledgers, arrears reports, deposits held, and property expenses.

### 7. Security Deposit Lifecycle Depth
- **Evidence:** `DepositRecord` is created and settled only inside `TenancyTerminateView` (`backend/apps/tenancies/views.py` lines 297–320).
- **What's needed:** Dedicated deposit payment recording on move-in, written deposit terms, itemised deduction proposals with photo evidence (distinguishing ordinary wear and tear), tenant dispute/acknowledgement workflow, and refund tracking independent of termination.

### 8. Interactive Map Discovery, Saved Searches & Listing Comparison
- **Evidence:** `web/src/app/page.tsx` supports category tiles, neighbourhood text search, min/max rent, and sorting (`newest`, `rent_asc`, `rent_desc`).
- **Missing:**
  - Interactive **map view** (Leaflet/Mapbox/Google Maps with property pins & approximate privacy-preserving locations).
  - **Saved searches & instant alerts** when matching Kampala listings are published.
  - **Side-by-side property comparison** for shortlisted homes.
  - **Server-side dynamic SEO metadata / OpenGraph tags** per listing page (`/listings/[id]`) for rich WhatsApp/social link previews.
  - **Recently viewed listings** persistence synced across devices.

### 9. Complete CRUD & Listing Media Management
- **Evidence:**
  - `ListingDetailView` (`backend/apps/properties/views.py` lines 182–194) exposes `GET` only — **no `PATCH` to edit headline, description, rent, deposit, rules, or availability date**.
  - `PropertyUnitsView` (lines 88–104) exposes `GET`/`POST` only — **no unit edit, occupancy override, or archive**.
  - `ListingMediaUploadView` (lines 229–253) exposes `POST` only — **no photo delete, caption edit, or cover/display-order reordering**.
- **What's needed:** Full edit/archive endpoints and corresponding inline UI controls inside `/business`.

### 10. Rich Maintenance Workflow & Cost Linking
- **Evidence:** `MaintenanceListCreateView` and `MaintenanceUpdateStatusView` (`backend/apps/operations/ops_views.py` lines 30–68) support creating a ticket and patching its `status`.
- **Missing:** Photo/video evidence uploads on creation and completion, technician/service-provider assignment, target deadline/SLA tracking, quotation submission & landlord approval, tenant confirmation of completion, status change timeline, and automatic linking of repair costs to `finance.Expense`.

### 11. Inspections with Photos, Meter Readings & Sign-Off
- **Evidence:** `TenancyInspectionsView` (`backend/apps/tenancies/views.py` lines 338–382) captures `inspection_type`, `summary`, and text-only `items` (`area`, `condition`, `notes`).
- **Missing:** Room-by-room photo uploads, **Yaka/UMEME prepaid electricity and NWSC water meter readings**, key/access handover checklist, and dual tenant + landlord acknowledgement/sign-off timestamps.

### 12. Real-Time Messaging & Automatic Event Notifications
- **Evidence:** `EnquiryMessage` is REST-only (`POST /enquiries/<id>/messages/`), and views across `enquiries`, `tenancies`, `finance`, and `operations` do **not** automatically create `Notification` rows when key events occur.
- **What's needed:** Auto-emit in-app `Notification` records on enquiries, replies, viewing requests/confirmations, application decisions, rent charges/payments, maintenance updates, verification results, and moderation outcomes; add notification preference controls; and introduce WebSockets (Django Channels) or SSE for live chat and unread counters.

### 13. Self-Service Verification Submissions & Fraud-Pattern Detection
- **Evidence:** Admins can record `VerificationRecord` entries manually via `POST /admin/verifications/`, but landlords/agents have no self-service document submission workflow, and there is no automated duplicate-listing or anomaly detector.
- **What's needed:** Private submission queue for advertiser ID/authority-to-advertise evidence, plus automated flagging rules (human-review only): duplicate photo `checksum_sha256` across unrelated listings, repeated contact details, sudden suspicious rent drops, and active listings on occupied units.

### 14. Digital Agreement Templates & Signing Workflow
- **Evidence:** `AgreementUploadView` saves uploaded PDFs with `status=DRAFT` and `is_legally_reviewed_template=False`. There is no endpoint to transition an agreement to `ACTIVE`/signed.
- **What's needed:** Uganda-lawyer-reviewed tenancy agreement generator pre-filled from tenancy terms, review/acceptance trail, legally appropriate e-signature integration, and tenant/landlord signed-copy vault.

---

## P2 — Cross-Platform Flutter Parity Gaps (`mobile/`)

`mobile/lib/core/api_client.dart` currently implements only **6 API methods** (`getListings`, `login`, `logout`, `getMe`, `getSavedListings`, `getEnquiries`, `getTenancies`), making the Flutter app a read-only tenant preview.

| Feature Area | Web (`web/`) | Flutter (`mobile/`) |
|---|---|---|
| Registration & password reset | Implemented (API + UI; OTP delivery pending) | **Missing** |
| Listing detail, photo gallery & amenities | Implemented | **Missing** |
| Save / unsave property toggle | Implemented | **Missing** (read-only list) |
| Submit enquiry, reply & request viewing | Implemented | **Missing** (read-only inbox) |
| Submit rental application & upload docs | Implemented | **Missing** |
| Report suspicious listing | Implemented | **Missing** |
| Rent schedule, balance, receipts & maintenance submission | Implemented (basic) | **Missing** (read-only tenancy list) |
| Landlord / Manager / Agent workspaces | Implemented (`/business`) | **Missing** |
| Windows desktop productivity UI (tables, exports, multi-pane) | N/A | **Missing** |
| Push notifications (FCM / APNs) & offline caching | N/A | **Missing** |
| iOS build & App Store signing | N/A | **Blocked (requires macOS / Xcode)** |

---

## P3 — Ecosystem, Monetisation & Scale

These align with Tuula's post-pilot East African expansion roadmap:

- **Subscriptions & Monetisation:** Free/Pro/Portfolio landlord & manager plans, per-unit billing, promoted listings (strictly separated from Trust & Safety badges), and invoice history.
- **Agent Commission Tracking:** Written authority & commission percentage records, attribution to closed tenancies, and payout status ledger.
- **Service Providers Marketplace:** Verified plumbers, electricians, cleaners, painters, and security providers with profiles, job quotes, assignments, completion evidence, and reviews.
- **Localisation & Accessibility:** Luganda and Swahili translations, optional USD/KES display alongside integer UGX, low-bandwidth WebP/AVIF thumbnail pipelines, and PWA installability / offline listing cache.
- **Analytics & Visualisations:** Monthly rent collection vs arrears time-series charts, vacancy duration/turnover metrics, per-property ROI/net yield, and cohort retention.
- **Observability & Reliability:** Error tracking (Sentry/APM), structured JSON logging + metrics dashboard, automated uptime probes, and verified scheduled PostgreSQL backups with tested restore playbooks.
- **Future Desktop Expansion:** macOS and Linux (including general Linux / Kali Linux compatibility testing).

---

## Recommended 3-Phase Closure Plan

| Phase | Target | Key Deliverables |
|---|---|---|
| **Phase A — Pilot Ready (Weeks 1–3)** | Close all **P0** blockers | S3 storage + presigned private downloads (`#20`), Email/SMS OTP delivery, scheduled rent-charge/overdue/reminder cron jobs, Playwright E2E + load test, Uganda legal/PDPO/privacy/terms pages (`#21`). |
| **Phase B — Marketplace & Ops Depth (Weeks 4–8)** | Close high-value **P1** gaps | MTN MoMo & Airtel Money collection + webhooks, PDF receipts & CSV exports, full listing/unit/media CRUD, interactive map + OG social previews, auto-notifications, maintenance/inspection photos & meter readings, duplicate-photo fraud flagging. |
| **Phase C — Mobile Parity & Growth (Weeks 9+)** | Close **P2** & **P3** roadmap | Full Flutter tenant + landlord/agent workflows, Windows desktop dashboard, FCM/APNs push notifications, macOS iOS release, subscriptions/promoted listings, agent commissions, service providers marketplace, Luganda/Swahili localisation. |


---

<!-- Source: KNOWN_ISSUES.md -->

# Tuula Known Issues

| ID | Area | Description | Status | Notes |
|---|---|---|---|---|
| ENV-001 | Local Environment | `docker` is not installed/available in PATH | Open | Using local SQLite fallback for sandbox unit tests; PostgreSQL via `DATABASE_URL` supported |
| ENV-002 | Local Environment | `npm.ps1` blocked by PowerShell `AuthorizationManager` policy | Open | Use `npm.cmd` or `cmd /c npm` when setting up Next.js |
| ENV-003 | Local Environment | `flutter` returned `Access is denied` in sandbox | Open | Verify Flutter SDK path/permissions before Stage 16 |
| REPO-001 | Repository Hygiene | No `.gitignore` file exists yet | Resolved | Added `.gitignore` in Stage 03; added `passwords.md`/`password.md` ignore rules on 2026-12-18 |
| BUG-01–04 | Backend & Web Workspaces | `?mine=1` ignored on listings, missing `UserProfile` guard, UI list unwrapping & payload mismatches (`net_paid`, `read_at`, charges, payments, expenses, grants, agreements), missing direct `POST /tenancies/`, and overlap check skipped `renewed` tenancies | Resolved | Fixed across backend & web (`Issue #25`); verified via `30/30` pytest & `next build` |
| INFRA-001 | Render Staging Storage | `STORAGE_BACKEND=local` uses ephemeral Render disk for user-uploaded photos/docs | Open (To Be Fixed) | Tracked in GitHub Issue `#20` — switch to S3-compatible storage before real pilot uploads |
| REL-001 | Pre-Pilot Release Gates | Playwright E2E, load testing, macOS iOS signing, and Uganda legal/PDPO/EFRIS review | Open (To Be Fixed) | Tracked in GitHub Issue `#21` |


---

<!-- Source: RELEASE_NOTES.md -->

# Tuula Release Notes

## v0.3.1-trial-and-security-hardening (2026-12-18)
- **Trial Seed & Bundled Photos (`backend/`):** Added bundled Kampala images (`apps/common/seed_images/`), Render build copy step, and upgraded `seed_demo` to provision 4 verified trial accounts, 3 published listings with photos, an approved application (`K-102`), a vacant unit (`B-202`), and an active tenancy with rent charge (`N-201`).
- **Security Hardening (`SEC-009`–`SEC-012`):** BFF proxy path sanitization & CSRF `Origin` checks, strict `DJANGO_SECRET_KEY` enforcement in staging/production, `Path.is_relative_to` on private downloads, and `maintenance.manage` RBAC + status validation.
- **Bug Fixes & Direct Tenancy (`BUG-01`–`BUG-04`):** Fixed `?mine=1` listing filter, workspace API payload/list unwrapping (`unwrapList()`, `net_paid`, `read_at`, multipart agreement upload, `Payment.Method`, charges, expenses, grants), direct `POST /api/v1/tenancies/` creation, and renewed tenancy overlap rejection.

## v0.3.0-responsive-marketplace (2026-12-17)
- **Responsive Marketplace & Gallery (`web/`):** Deep Navy / Electric Blue / Cyan design system, Kampala hero photography, horizontally scrollable category tiles, touch-swipe & zoomed lightbox gallery, sticky mobile enquiry bar, and recently viewed tracking.
- **Three Separated Workspaces (`web/`):** Dedicated Business Owner (`/business`), Buyer/Tenant (`/tenant`), Central Administration (`/admin`), and Workspace Switcher (`/workspace`) routes.
- **Central Admin APIs (`backend/`):** Added `/api/v1/admin/users/`, `/api/v1/admin/users/<user_id>/status/`, and `/api/v1/admin/verifications/` with strict `platform_admin`/`moderator` RBAC and audit logging.

## v0.2.0-ui-overhaul (2026-12-16)
- **Complete Web UI/UX Overhaul (`web/`):** Redesigned Kampala discovery (`/`), full-screen lightbox & viewing/application flows (`/listings/[id]`), advertiser public profile (`/advertisers/[id]`), full Tenant/Landlord/Manager/Agent portal (`/workspace`), and Super Admin + Trust & Safety console (`/moderation`).
- **Backend Enhancements (`backend/`):** Added `bathrooms`/`amenity`/`available_by`/`sort` search filters, safe advertiser profile fallback, and `/api/v1/admin/overview/` endpoint.

## v0.1.0-pilot-ready (2026-12-16)
- **Backend (`backend/`):** Django 5.2.3 + DRF 3.16.0 modular monolith with `/api/v1/` OpenAPI schema, unified single-account identity, action-scoped RBAC, Kampala property/unit/listing lifecycle, Trust & Safety reporting/moderation/appeals, viewings/applications with private document downloads, overlap-protected tenancies, integer-UGX append-only finance & ordinary receipts, maintenance, notifications, and S3-compatible object storage adapter.
- **Website (`web/`):** Next.js 16.5.2 + TypeScript app with `HttpOnly` `SameSite=Lax` BFF cookies, Kampala discovery, detail/enquiry/report, `/saved`, `/moderation`, `/forgot-password`, and full `/workspace` portal.
- **Mobile & Desktop (`mobile/`):** Flutter 3.50.1 shared client (`Discover`, `Saved`, `Inbox`, `My Home`, `Account`).
- **Infrastructure & Ops:** GitHub Actions CI, Dockerfiles + `docker-compose.yml`, Neon PostgreSQL 16 staging (`cool-frost-37836692`) migrated & snapshot-backed, and `docs/OPERATIONS_RUNBOOK.md`.


---

<!-- Source: WORK_LOG.md -->

# Tuula Work Log

## 2026-12-19 — Complete UI/UX Redesign, Official Tuula Logo, Light/Dark Themes & Unique Kampala Photography
- Added official Tuula logo (`web/public/images/tuula-logo.png`, `docs/screenshots/tuula-logo.png`) and created crisp theme-adaptive vector `TuulaLogo.tsx` (navy roof, orange panes, electric-blue skyline, cyan swoosh, bold wordmark with orange location pin inside `a`, tagline + orange underline arc).
- Generated 4 varied authentic Kampala property photos (`kampala-kololo-residence.jpg`, `kampala-bedsitter.jpg`, `kampala-muzigo-courtyard.jpg`, `kampala-bedroom-suite.jpg`), bundled into `web/public/images/` and `backend/apps/common/seed_images/`, and updated `seed_demo.py` so every published listing has its own unique cover photo and 3-photo gallery.
- Added runtime Next.js image proxy `web/src/app/api/media/[...path]/route.ts` and updated `mediaUrl()` in `web/src/lib/api.ts` to remove build-time `NEXT_PUBLIC_API_BASE_URL` fragility.
- Upgraded `web/src/styles/tokens.css` to exact Tuula tokens (`#102A56`, `#1677FF`, `#FF8A24`, `#00BCEB`) with complete Light (`#F7F9FC` / `#FFFFFF`) and Dark (`#0B1220` / `#121D30` / `#18263D`) themes, zero-flash `<script>` init + `ThemeProvider.tsx`, `TrustBadge.tsx`, `MiniAreaChart.tsx`, `ModalDrawer.tsx`, and `WorkspaceShell.tsx`.
- Redesigned `Navbar.tsx`, `layout.tsx` footer, `/` marketplace (with expandable advanced filters & Save Search), `PropertyCard.tsx`, `/listings/[id]` (fullscreen lightbox, keyboard nav, swipe, amenities/utilities icons, report form), `/business` (navy sidebar, live financial chart, modal forms, clean tables), `/tenant` (distinct friendly light-first sidebar, active home snapshot, recommended cards), `/admin` (dark command-centre sidebar, platform chart, moderation unwrapping fix, searchable users, audit table), `/login`, `/register`, `/workspace`, and `/saved`.
- Verified `30/30` `pytest`, `0` TS errors, `next build` (`16/16` routes), `360px–1440px` zero horizontal overflow across all 5 core pages, and visually inspected 10 fresh light/dark/mobile screenshots in `docs/screenshots/`.

## 2026-12-18 — Trial Photos & Verified Accounts, Cybersecurity Audit (`SEC-009`–`SEC-012`), Bug Fixes (`BUG-01`–`BUG-04`) & Direct Tenancy Creation
- Added `passwords.md` / `password.md` to `.gitignore`, bundled 3 Kampala property images in `backend/apps/common/seed_images/`, and updated `render.yaml` to copy them to `media/listings/demo/` during build.
- Upgraded `seed_demo.py` (no hardcoded trial passwords) and seeded both local SQLite and Neon staging (`cool-frost-37836692`) with 4 verified trial accounts (`admin`, `landlord`, `agent`, `tenant`), 3 properties, 5 units, 3 published listings with photos, approved application `K-102`, vacant unit `B-202`, and active tenancy `N-201` with pending `RentCharge`. Wrote local gitignored `passwords.md`.
- Fixed `SEC-009` (BFF proxy path sanitization + CSRF `Origin` checks), `SEC-010` (strict `DJANGO_SECRET_KEY` required in staging/production), `SEC-011` (`Path.is_relative_to`), and `SEC-012` (`maintenance.manage` RBAC + `400` invalid status).
- Fixed `BUG-01` (`?mine=1` + missing `UserProfile` guard), `BUG-02` (`unwrapList()`, `net_paid`, `read_at`, aligned payloads & multipart agreement upload), `BUG-03` (direct `POST /api/v1/tenancies/` + UI form), and `BUG-04` (overlap check includes `renewed` tenancies).
- Posted findings to GitHub Issues `#22`–`#25` and verified `30/30` `pytest`, `0` OpenAPI errors, `pip check` clean, `npm audit --omit=dev` (`0` vulns), `tsc --noEmit`, `next build` (`16` routes), and `flutter test` (`1/1`).

## 2026-12-17 — Responsive Marketplace Redesign & Three-Workspace Separation (Direct on `main`)
- Updated `web/src/styles/tokens.css`, `Navbar.tsx`, `PropertyCard.tsx`, `page.tsx`, and `listings/[id]/page.tsx` to Deep Navy (`#0F2544`), Electric Blue (`#1D63ED`), Cyan (`#06B6D4`), and Soft Grey (`#F4F6F9`) with responsive mobile-first layouts (`360px`–`1440px`), zero horizontal overflow, sticky mobile enquiry bar, touch-swipe image gallery, full-screen lightbox with zoom, and Kampala photography (`web/public/images/`).
- Separated the three core workspaces: Business Owner (`/business`), Buyer/Tenant (`/tenant`), Central Administration (`/admin` & `/moderation`), and Workspace Switcher (`/workspace`).
- Expanded Central Admin APIs (`backend/apps/operations/trust_views.py` & `urls.py`) with `/api/v1/admin/users/`, `/api/v1/admin/users/<user_id>/status/`, `/api/v1/admin/verifications/`, and expanded `/api/v1/admin/overview/`.
- Added `backend/apps/common/tests/test_admin_endpoints.py` and verified `25/25` `pytest`, `0` OpenAPI errors, `tsc --noEmit`, `next build` (`16` routes), and `flutter test` (`1/1`).

## 2026-12-16 — Complete UI/UX & Product Experience Overhaul (Direct on `main`)
- Audited repo and live Render deployment (`tuula-api` + `tuula-web`); hardened `ListingPublicSerializer` against missing `UserProfile`, added `bathrooms`/`amenity`/`available_by`/`sort` filters, added `/api/v1/admin/overview/`, and added GET cold-start retry in Next.js BFF proxy.
- Redesigned Homepage (`/`): Kampala neighbourhood pills, min/max rent, beds/baths/amenity/date filters, sorting, pagination, saved searches, List/Area view toggle, and Save/Share actions on `PropertyCard`.
- Upgraded Property Detail (`/listings/[id]`): full-screen image lightbox, Viewing request & Rental Application tabs, Save/Share/Report, Advertiser Identity Panel, Other Properties from Advertiser, and dedicated `/advertisers/[id]` profile page.
- Upgraded `/workspace` (Role/Org Switcher, Tenant vs Landlord/Manager/Agent mode, Properties/Units/Listings/Grants, Enquiries, Viewings, Applications, Tenancies/Balances/Payments/Move-out, Maintenance, Notifications, Active Sessions) and `/moderation` (Super Admin overview + queue).
- Verified `24/24` `pytest`, `tsc --noEmit` + `next build` (`14/14` routes), and `flutter test` (`1/1`).

## 2026-12-16 — Stage 20 Readiness: S3 Storage Adapter, Web Dockerfile & Operations Runbook
- Added S3-compatible object storage adapter (`STORAGE_BACKEND=s3`) in `backend/apps/common/storage.py` and updated `backend/.env.example`.
- Added `web/Dockerfile` and wired `web` service into `docker-compose.yml`.
- Added `docs/OPERATIONS_RUNBOOK.md` (pilot monitoring checklist, SEV-1/2/3 incident workflow, backup/restore & rollback procedures).
- Re-verified `24/24` backend `pytest` passing.

## 2026-12-16 — Staging PostgreSQL 16 Provisioned & Verified (Stage 19)
- Created Neon PostgreSQL 16 staging project `tuula-staging` (`cool-frost-37836692`, `aws-eu-central-1`).
- Applied all Django migrations (`58` PostgreSQL tables) and ran `seed_demo` cleanly against PostgreSQL 16.
- Verified backup snapshot `snap-square-bread-bhpi89mj` (`tuula-staging-baseline-2026-12-16`) and queried seeded Kampala listing via `run_sql`.

## 2026-12-16 — Phase 4: Remaining Backend Domain APIs
- Implemented listing lifecycle endpoints (`pause`, `mark-unavailable`, `confirm-availability`), `PropertyManagementGrant` issue/revoke, private `Agreement` download (`403`/`200` + audit), `Inspection` create/list, `Tenancy` `renew` & `terminate` (with `DepositRecord` settlement & unit vacancy sync), and active session list/revoke (`/auth/sessions/`).
- Verified `24/24` backend `pytest` tests passing and `drf-spectacular --validate` with `0` errors.

## 2026-12-16 — Phase 3: HttpOnly BFF Auth (`SEC-007`), Full Web Workspace & Flutter Screens
- Closed `SEC-007`: replaced `localStorage` JWTs with Next.js `HttpOnly` `SameSite=Lax` cookies via `/api/auth/login`, `/register`, `/logout`, `/session`, and `/api/proxy/[...path]` (with automatic refresh).
- Expanded `/workspace` with Properties & Units, Listing creation/publishing, Enquiries reply, Tenancies & Manual UGX Payment recording, and Maintenance tabs; added `/forgot-password` and moderator decision controls on `/moderation`.
- Replaced all placeholder tabs in `mobile/` with real `SavedScreen`, `InboxScreen`, `MyHomeScreen`, and `AccountScreen` connected to `TuulaApiClient`.
- Verified `web/` (`tsc --noEmit` + `next build`, 13 routes), `mobile/` (`flutter analyze` 0 errors, `flutter test` 1/1), and `backend/` (`22/22` pytest).

## 2026-12-16 — Phase 2 Hardening, Appeals, Private Downloads & Web Pages
- Closed `SEC-008` with `TuulaTokenRefreshView` (blocks suspended users) and added `/auth/password-reset/request/` + `/confirm/` (blacklists all outstanding refresh tokens).
- Added `/api/v1/moderation/<case_id>/appeal/` and authenticated `/api/v1/applications/<pk>/documents/<doc_id>/download/` with audit logging.
- Added `/saved` and `/moderation` pages to `web/` and verified `next build` (`8/8` routes) and `22/22` backend `pytest` tests passing.

## 2026-12-16 — Stages 17–19: Integration, Security Audit & Deployment Readiness
- Added `seed_demo` management command (`apps/common/management/commands/seed_demo.py`) for synthetic Kampala demo data.
- Verified live Django HTTP server responses (`200 OK` on `/api/v1/health/live/` and `/api/v1/listings/`).
- Added Stage 18 security tests (`test_stage18_security_audit.py`: SQLi/XSS handling + auth `429` rate limiting); verified `18/18` pytest passing, `pip check` clean, and `DJANGO_ENV=production manage.py check --deploy` with 0 security warnings.
- Resolved `SEC-001` (`postcss` high-severity advisory) by upgrading `next` to `16.5.2`; re-verified `npm audit --omit=dev` (`0 vulnerabilities`), `tsc --noEmit`, and `next build`.
- Added `.github/workflows/ci.yml`, `backend/Dockerfile`, and `docker-compose.yml`.

## 2026-12-16 — Stage 16: Next.js Website & Flutter Mobile/Windows Clients
- Built `web/` (Next.js 15 + TypeScript) with design tokens (`tokens.css` light/dark mode), typed `/api/v1/` client, Kampala Discovery (`/`), Property Detail + Advertiser Identity Panel + Enquiry + Trust & Safety Report (`/listings/[id]`), Auth (`/login`, `/register`), and Landlord/Tenant Workspace (`/workspace`).
- Verified `web/`: `tsc --noEmit` (0 errors) and `next build` (all routes built).
- Built `mobile/` (Flutter 3.50.1 / Dart 3.14.0) with `TuulaApiClient`, `ListingModel`, `DiscoveryScreen`, and adaptive `NavigationBar`/`NavigationRail`.
- Verified `mobile/`: `flutter pub get` and `flutter test` (`1/1` passed).

## 2026-12-16 — Stages 10–15: Viewings, Applications, Tenancies, Finance, Maintenance, Notifications & Analytics
- Implemented `/api/v1/` endpoints for Viewings (conflict prevention), Applications + Private Document upload, Tenancy activation (`activate_tenancy` + `parse_date`), Versioned Agreements, Rent Charges, Idempotent Manual Payments + Reversals + Ordinary non-EFRIS Receipts, Property Expenses, Maintenance Requests, Notifications, and Role-Scoped Landlord Analytics.
- Verified `16/16` pytest tests passing across the full backend lifecycle and cross-tenant isolation.

## 2026-12-16 — Stages 07–09: Properties, Listings, Discovery, Enquiries & Trust & Safety
- Implemented `/api/v1/properties/`, `/properties/<id>/units/`, `/listings/` (public search/filter + advertiser identity strip), `/listings/<id>/publish/`, `/listings/<id>/media/`, `/advertisers/<id>/`, `/me/saved-listings/`, and `/listings/<id>/enquiries/`.
- Implemented Trust & Safety reporting (`/listings/<id>/reports/` with `property-does-not-exist` and listing snapshots), moderator queue (`/admin/reports/`), and decision/audit actions (`/admin/moderation/<case_id>/decide/`).
- Verified `15/15` pytest tests passing and `drf-spectacular --validate` with 0 errors.

## 2026-12-16 — Stages 04–06: Backend Foundation, Security & Unified Identity
- Implemented `/api/v1/` endpoints for registration (email/Ugandan phone + personal workspace), login, JWT refresh rotation, logout blacklisting, `/me/` profile & workspaces, contact verification (SHA-256 hashed codes), and organisation/member management.
- Implemented `sanitize_and_store_public_image` (Pillow magic-byte validation + EXIF/GPS stripping) and `store_private_document`.
- Validated OpenAPI schema with `drf-spectacular --validate` (0 warnings/errors).
- Verified 13/13 pytest tests passing across data integrity, auth, organisation isolation, mass-assignment protection, and security headers.

## 2026-12-16 — Stage 03: Database and Data Integrity
- Added `.gitignore`, `backend/requirements.txt`, `backend/.env.example`, `docs/DATABASE_ERD.md`, and `backend/pytest.ini`.
- Initialized Django 5.2.3 + DRF 3.16.0 modular monolith under `backend/` (`tuula_config` + `apps.common`, `accounts`, `organisations`, `properties`, `enquiries`, `tenancies`, `finance`, `operations`).
- Implemented canonical UUID models, integer-UGX constraints, partial unique published-listing-per-unit constraint, and initial migrations.
- Implemented `get_accessible_properties`, `activate_tenancy` (transactional overlap guard), `record_manual_payment` (idempotent + FIFO allocation + ordinary receipt), `reverse_payment`, and `compute_tenancy_balance`.
- Verified `manage.py migrate`, `manage.py makemigrations --check --dry-run`, and `pytest` (`4 passed`).

## 2026-12-16 — Stages 00–02: Audit, Requirements, UI/UX & Doc Consolidation
- Audited repository, created canonical `docs/UI_UX_GUIDELINES.md`, `docs/TESTING_STRATEGY.md`, `docs/RELEASE_NOTES.md`, `docs/ROLE_PERMISSION_MATRIX.md`, `docs/USER_JOURNEYS.md`, and consolidated duplicate markdown files.
