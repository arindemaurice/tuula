<p align="center">
  <img src="docs/screenshots/tuula-logo.png" alt="Tuula — Smarter Renting. Better Living." width="340" />
</p>

# Tuula

**Smarter Renting. Better Living.**

[![Stage](https://img.shields.io/badge/Stage-Pre--Pilot%20Ready-2563EB)](#project-status--missing-features-analysis)
[![Market](https://img.shields.io/badge/Market-Uganda%20%7C%20East%20Africa-06B6D4)](#built-for-every-role-in-ugandas-rental-ecosystem)
[![Backend](https://img.shields.io/badge/Backend-Django%20REST%20%2B%20PostgreSQL-0F2544)](#architecture--tech-stack)
[![Web](https://img.shields.io/badge/Web-Next.js%2016%20%2B%20TypeScript-0F2544)](#architecture--tech-stack)
[![Mobile](https://img.shields.io/badge/Mobile%20%26%20Desktop-Flutter-02569B)](#architecture--tech-stack)
[![Wiki](https://img.shields.io/badge/Docs-GitHub%20Wiki-16A34A)](https://github.com/arindemaurice/tuula/wiki)

Tuula is a Uganda-first property technology platform that connects **tenants, landlords, property managers, and authorised rental agents** in one transparent workflow — from trustworthy home discovery and applications to active tenancies, auditable UGX rent tracking, maintenance, and trust & safety moderation.

> **Positioning:** One platform for discovering, renting, and managing property across Uganda and wider East Africa.  
> **Quick links:** [Product Showcase](#product-showcase) · [Who It's For](#built-for-every-role-in-ugandas-rental-ecosystem) · [Architecture](#architecture--tech-stack) · [Quick Start](#local-quick-start) · [Missing Features Analysis](docs/MISSING_FEATURES_ANALYSIS.md) · [GitHub Wiki](https://github.com/arindemaurice/tuula/wiki)

![Tuula Marketplace Hero — Discover available rooms, apartments, and houses across Kampala, Uganda](docs/screenshots/01-marketplace-hero.png)

---

## Product Showcase

Every screenshot below is captured directly from the live Tuula web application running against the Django REST API and seeded Kampala trial data.

### 1. Public Marketplace & Verified Kampala Discovery
Tenants filter by **neighbourhood, property category** (Single Rooms, Bedsitters, Muzigo, Apartments, Houses, Hostels, Shared, Commercial), and **UGX rent range** — with transparent advertiser identities and explicit verification badges on every listing.

![Tuula Featured Kampala Listings with UGX pricing and Identity checked verification badges](docs/screenshots/02-marketplace-listings.png)

### 2. Listing Detail, Transparent Pricing & Trust Controls
Rich photo galleries, unit-level rent and deposit details, responsible advertiser profile, direct **Save / Share / Enquire / Viewing / Apply** actions, and built-in **Report Listing** controls to combat fake or already-occupied ads.

![Tuula Listing Detail showing gallery, UGX pricing, advertiser verification, and trust controls](docs/screenshots/03-listing-detail.png)

### 3. Business Owner Workspace — Portfolio & Listings Control
Built for landlords, property managers, and authorised agents. Track live occupancy, published/draft listings, expected vs received rent, arrears, and expenses — then register properties, add individual units, publish listings, upload photos, and manage delegated agent authority grants.

![Tuula Business Owner Workspace showing KPI cards, properties, units, and listing management](docs/screenshots/04-business-portfolio.png)

### 4. Tenancies, Rent Ledger & Manual Payment Reconciliation
Direct tenancy activation (or 1-click conversion from an approved application) with **server-side overlap protection** blocking conflicting active or renewed tenancies on the same unit. Record partial or full cash, bank, MTN MoMo, or Airtel Money payments into an **append-only UGX integer ledger** with reversals and ordinary receipts.

![Tuula Business Workspace Tenancies and Finance tab with direct tenancy creation and Unit N-201 rent ledger](docs/screenshots/05-business-tenancies-finance.png)

### 5. Dedicated Tenant Portal — Home, Rent Balance & Maintenance
Tenants get a single calm workspace to track saved homes, enquiries, viewings, rental applications, active tenancy terms, **charged / net paid / balance** figures, tenancy agreements, and maintenance requests.

![Tuula Tenant Portal displaying active tenancy Unit N-201, rent balance breakdown, and maintenance request form](docs/screenshots/06-tenant-portal.png)

### 6. Central Administration, Verification & Moderation
Platform administrators oversee user accounts, business organisations, published listings, open Trust & Safety reports, verification records, suspensions, and audit trails — ensuring accountability across every marketplace action.

![Tuula Central Administration dashboard showing platform KPIs, users, verification, moderation, and audit logs](docs/screenshots/07-admin-governance.png)

### 7. Mobile-First & Dark Mode Experiences
Designed for Uganda's smartphone-first internet with complete, individually tuned **Light** and **Dark** themes (zero-flash preference persistence) — verified with **zero horizontal overflow across `360px`, `390px`, `430px`, `768px`, `1024px`, and `1440px`**.

| Dark Mode Marketplace (Desktop) | Mobile Light (`390×844`) | Mobile Dark (`390×844`) |
|---|---|---|
| ![Tuula Marketplace Dark Mode](docs/screenshots/09-marketplace-dark.png) | ![Tuula Mobile Light Mode](docs/screenshots/08-mobile-responsive.png) | ![Tuula Mobile Dark Mode](docs/screenshots/10-mobile-dark.png) |

---

## Built for Every Role in Uganda's Rental Ecosystem

| Role | What They Do on Tuula |
|---|---|
| **Tenants** | Discover verified homes by neighbourhood, category, and UGX budget; save & share listings; enquire, request viewings, and apply; track rent balances, agreements, and maintenance requests. |
| **Landlords** | Manage multi-unit properties (apartments, muzigo, houses, hostels, commercial); review applications; activate tenancies; record partial/full payments; track arrears, expenses, and occupancy. |
| **Property Managers** | Oversee portfolios on behalf of owners with scoped, organisation-based permissions. |
| **Authorised Agents** | Advertise only units covered by an active, revocable `PropertyManagementGrant` — proving authority to tenants without exposing owner financial records. |
| **Platform Admins & Moderators** | Issue scoped verification badges, review listing reports with preserved snapshots, decide moderation actions & appeals, manage account statuses, and audit system events. |

---

## Trust, Safety & Financial Integrity

- **Honest verification labels:** Clearly separates *Identity checked*, *Authority to advertise checked*, and *Property checked* — never implying a phone check guarantees legal land ownership.
- **No floating-point money:** All rent charges, deposits, payments, reversals, and expenses are stored as whole **integer UGX** values inside an append-only `FinancialEvent` ledger (`backend/apps/finance/models.py`).
- **Clear non-EFRIS receipts:** Ordinary Tuula payment receipts are explicitly distinguished from official URA EFRIS fiscal receipts.
- **Separate entities:** `Property` → `Unit` → `Listing` → `Tenancy` remain distinct so historical tenancies and advertisements are preserved without overwriting building records.
- **Security by design:** HttpOnly BFF session cookies on Next.js, JWT rotation & blacklisting on Django, server-side RBAC/tenant isolation, EXIF-stripping image uploads, magic-byte private document validation, and full audit logging (`SEC-001`–`SEC-012` resolved).

---

## Architecture & Tech Stack

Tuula follows an **API-first modular monolith** architecture shared by every client:

| Layer | Path | Technology | Status |
|---|---|---|---|
| **Backend REST API** | [`backend/`](backend/) | Python 3.13, Django, DRF, SimpleJWT, drf-spectacular (OpenAPI), PostgreSQL (SQLite local fallback) | `30/30` pytest passing |
| **Web Marketplace & Portals** | [`web/`](web/) | Next.js 16, React 19, TypeScript, Lucide Icons, HttpOnly BFF proxy | `16` routes built, `0` TS errors |
| **Android, iOS & Windows** | [`mobile/`](mobile/) | Flutter (`flutter_secure_storage`, `http`) | Read-only tenant preview (parity pending) |
| **Deployment** | [`render.yaml`](render.yaml), [`docker-compose.yml`](docker-compose.yml) | Render blueprint + Neon PostgreSQL 16 staging | Staging ready (S3 migration tracked in `#20`) |

---

## Local Quick Start

### 1. Backend API (Django)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo  # Seeds synthetic Kampala properties, photos, and trial accounts
python manage.py runserver 127.0.0.1:8000
```
API docs will be available at `http://127.0.0.1:8000/api/v1/docs/`.

### 2. Web App (Next.js)
```bash
cd web
npm ci
# Copy .env.example to .env.local (defaults to http://127.0.0.1:8000/api/v1)
npm run dev
```
Open `http://localhost:3000`.

### 3. Run Backend Tests
```bash
cd backend
pytest
```

> **Note:** Never commit real credentials or `.env` files. `passwords.md` is gitignored for local trial accounts.

---

## Project Status & Missing Features Analysis

Tuula has completed **Stages 00–19** (see [`docs/EXECUTION_STATUS.md`](docs/EXECUTION_STATUS.md)) and is preparing for **Stage 20 — Kampala Pilot & Production Operations**.

We completed a full codebase-grounded gap analysis in **[`docs/MISSING_FEATURES_ANALYSIS.md`](docs/MISSING_FEATURES_ANALYSIS.md)** (and on the [GitHub Wiki](https://github.com/arindemaurice/tuula/wiki/Missing-Features-and-Roadmap)). Key priorities:

| Priority | Summary of Remaining Work |
|---|---|
| **P0 — Pilot Blockers** | Outbound Email/SMS OTP delivery; persistent S3 object storage + presigned private downloads ([Issue `#20`](https://github.com/arindemaurice/tuula/issues/20)); scheduled jobs for rent charges, overdue transitions, reminders & 14-day freshness decay; Playwright E2E, load testing, Uganda Landlord & Tenant Act 2022 legal review & PDPO privacy compliance ([Issue `#21`](https://github.com/arindemaurice/tuula/issues/21)). |
| **P1 — Core Product Depth** | MTN Mobile Money & Airtel Money collection + webhooks; PDF receipts & CSV exports; standalone security deposit lifecycle; interactive map discovery, saved searches & listing comparison; full listing/unit/media edit & delete CRUD; maintenance/inspection photos & Yaka/NWSC meter readings; automatic event notifications & live chat; self-service verification uploads & duplicate-photo fraud detection; e-signed agreement templates. |
| **P2 — Cross-Platform Parity** | Full Flutter write/mutation flows (registration, apply, enquire, save, report, rent balance, maintenance), Landlord/Agent/Windows desktop dashboards, FCM/APNs push notifications, and macOS/Xcode iOS signing. |
| **P3 — Ecosystem & Scale** | Subscriptions & promoted listings, agent commission payouts, service providers marketplace, Luganda/Swahili localisation, analytics charts, Sentry/APM observability, and macOS/Linux desktop targets. |

---

## Documentation & Wiki

Visit the **[Tuula GitHub Wiki](https://github.com/arindemaurice/tuula/wiki)** for the marketing overview, visual product tour, and roadmap. Detailed technical docs live in `docs/`:

| Document | Purpose |
|---|---|
| [Missing Features Analysis](docs/MISSING_FEATURES_ANALYSIS.md) | Prioritised P0–P3 gap analysis against the roadmap |
| [Master Product Roadmap](docs/MASTER_ROADMAP.md) | Full product vision, Uganda market strategy & lifecycle blueprint |
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Functional & non-functional requirements and acceptance criteria |
| [System Architecture](docs/SYSTEM_ARCHITECTURE.md) | Modular monolith design across API, web & Flutter |
| [Database Design](docs/DATABASE_DESIGN.md) & [ERD](docs/DATABASE_ERD.md) | Schema, constraints & entity relationships |
| [API Specification](docs/API_SPECIFICATION.md) | Versioned REST API contracts |
| [Role & Permission Matrix](docs/ROLE_PERMISSION_MATRIX.md) | Scoped RBAC & property grant rules |
| [Security Architecture](docs/SECURITY_ARCHITECTURE.md) & [Findings](docs/SECURITY_FINDINGS.md) | Security baseline, threat controls & resolved findings |
| [Deployment Architecture](docs/DEPLOYMENT_ARCHITECTURE.md) & [Runbook](docs/OPERATIONS_RUNBOOK.md) | Hosting, staging, env vars & operational procedures |
| [Execution Status](docs/EXECUTION_STATUS.md) & [Known Issues](docs/KNOWN_ISSUES.md) | Stage tracker & open infrastructure/release items |
| [Testing Strategy](docs/TESTING_STRATEGY.md) & [Results](docs/TEST_RESULTS.md) | Automated test coverage & verification records |
| [UI/UX Guidelines](docs/UI_UX_GUIDELINES.md) & [User Journeys](docs/USER_JOURNEYS.md) | Design system tokens & core user flows |
| [Architecture Decisions](docs/ARCHITECTURE_DECISIONS.md) | ADRs covering key technical trade-offs |
| [Release Notes](docs/RELEASE_NOTES.md) & [Work Log](docs/WORK_LOG.md) | Milestone history and delivery log |

---

**Working definition of success:** A landlord can publish a real available unit, a tenant can find it and request a viewing, the landlord can accept an application and create a tenancy, and both parties can see an accurate rent schedule and payment balance.
