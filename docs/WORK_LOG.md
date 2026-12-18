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
