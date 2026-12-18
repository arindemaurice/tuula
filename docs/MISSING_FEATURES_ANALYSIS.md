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
