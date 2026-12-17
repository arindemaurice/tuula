# Tuula Release Notes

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
