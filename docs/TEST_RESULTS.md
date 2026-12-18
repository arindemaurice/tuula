# Tuula Test Results

**Last updated:** 2026-12-16 (Stage 03)

| Stage | Suite | Command | Result | Notes |
|---|---|---|---|---|
| 00 | Repository & Environment Audit | `git status`, `gh pr list`, `gh issue list` | Passed | Clean baseline verified |
| 01 | Requirements & Traceability | Manual specification cross-check | Passed | Role matrix, journeys, and ADRs aligned |
| 02 | UI/UX Guidelines | Manual design & state check | Passed | Light/dark tokens, WCAG AA, advertiser identity strip |
| 03 | Database & Data Integrity | `.\.venv\Scripts\pytest.exe` + `makemigrations --check --dry-run` | Passed (`4 passed in 9.97s`) | Phone norm, unique/partial-unique constraints, org/property isolation, tenancy overlap, partial payment + idempotency + reversal |
| 04–06 | API Foundation, Security & Identity | `.\.venv\Scripts\pytest.exe` + `manage.py spectacular --validate` | Passed (`13 passed in 17.61s`) | Health, OpenAPI schema, register/login/logout/refresh, hashed OTPs, org IDOR & vertical privilege checks, EXIF-stripped uploads, mass-assignment & headers |
| 07–09 | Properties, Discovery, Enquiries & T&S | `.\.venv\Scripts\pytest.exe` + `manage.py spectacular --validate` | Passed (`15 passed in 17.95s`) | Property/unit/listing lifecycle, public search + advertiser identity privacy, enquiry isolation, `property-does-not-exist` report, moderator-only queue & suspension |
| 10–15 | Lifecycle, Finance, Ops & Analytics | `.\.venv\Scripts\pytest.exe` | Passed (`16 passed in 19.78s`) | Viewings, private app docs, tenancy overlap/activation, versioned agreements, partial UGX payments + receipts + reversals, maintenance, expenses, scoped analytics |
| 16 (Web) | Next.js TypeScript Website | `npm.cmd run typecheck` & `npm.cmd run build` | Passed | 0 TypeScript errors; all 5 App Router routes compiled |
| 16 (Flutter) | Flutter Mobile & Desktop Client | `flutter test` | Passed (`1/1`) | Widget navigation & title test passed (`flutter analyze` had 0 errors, 2 `material.dart` deprecation infos) |
| 17 | Live HTTP Integration | `runserver` + `Invoke-WebRequest` (`/health/live/`, `/listings/`) | Passed (`200 OK`) | Live API returns seeded Kampala listing with advertiser identity strip |
| 18 | Security & Dependency Audit | `pytest`, `check --deploy`, `pip check`, `npm audit --omit=dev` | Passed (`18/18`, `0 vulns`) | SQLi/XSS/rate-limit `429` tests pass; `0` Django security warnings; `next@16.5.2` resolved `SEC-001` |
| 19 (Web) | Next.js 16.5.2 Build | `npm.cmd run typecheck && npm.cmd run build` | Passed | 0 TypeScript errors; all routes compiled after security upgrade |
| Pentest | Loophole & Hardening Regression | `.\.venv\Scripts\pytest.exe` | Passed (`20/20`) | Agent/caretaker vertical escalation blocked (`403`), terminal state guards (`409`), fuzzing (`400`), payment reversal reopens `RentCharge` |
| Phase 2 | Auth, Private Docs, Appeals & Web | `.\.venv\Scripts\pytest.exe` & `npm.cmd run build` | Passed (`22/22` backend, `8/8` web routes) | `SEC-008` closed, password reset revokes tokens, private doc download auth (`403`/`200`), moderation appeal, `/saved` & `/moderation` pages built |
| Phase 3 | BFF Auth (`SEC-007`), Full Web & Flutter | `npm.cmd run typecheck && build`, `flutter test`, `pytest` | Passed (`13/13` web routes, `1/1` Flutter, `22/22` backend) | HttpOnly BFF proxy, full `/workspace` tabs, `/forgot-password`, moderation actions, and all 5 Flutter screens verified |
| Phase 4 | Remaining Backend Domain APIs | `.\.venv\Scripts\pytest.exe` & `spectacular --validate` | Passed (`24/24` backend, `0` OpenAPI errors) | Listing pause/unavailable/freshness, property grants + revocation, agreement download, inspections, tenancy renew/terminate + deposit, active sessions |
| Stage 19 (DB) | Neon PostgreSQL 16 Staging | `manage.py migrate`, `seed_demo`, `create_snapshot`, `run_sql` | Passed (`58` tables, snapshot `snap-square-bread-bhpi89mj`) | All canonical migrations applied to Neon PostgreSQL 16 (`cool-frost-37836692`); seeded Kampala listing & backup snapshot verified |
| UI/UX Overhaul | Full Web, Backend & Flutter | `pytest`, `spectacular --validate`, `tsc --noEmit`, `next build`, `flutter test` | Passed (`24/24` backend, `14/14` web, `1/1` Flutter) | Homepage filters/neighbourhoods/pagination/area-view, lightbox, viewing/application/tenancy/payment/admin UI, safe advertiser profile fallback, proxy cold-start retry |
| Marketplace Redesign | Full Backend, Web & Flutter | `pytest`, `spectacular --validate`, `tsc --noEmit`, `next build`, `flutter test` | Passed (`25/25` backend, `16` web routes, `1/1` Flutter) | Responsive Deep Navy/Electric Blue/Cyan marketplace, swipeable gallery + lightbox, `/business`, `/tenant`, `/admin` workspaces, and admin RBAC endpoint tests |
| Trial Seed & Security Pass | Full Backend, Web & Flutter | `pytest`, `spectacular --validate`, `pip check`, `check --deploy`, `npm audit --omit=dev`, `tsc --noEmit`, `next build`, `flutter test` | Passed (`30/30` backend, `0` vulns, `16` web routes, `1/1` Flutter) | Verified `SEC-009`–`SEC-012`, `BUG-01`–`BUG-04`, direct `POST /tenancies/`, renewed overlap `409`, and idempotent `seed_demo` with bundled images |
