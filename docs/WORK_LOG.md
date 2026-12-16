# Tuula Work Log

## 2026-12-16 — Stage 03: Database and Data Integrity
- Added `.gitignore`, `backend/requirements.txt`, `backend/.env.example`, `docs/DATABASE_ERD.md`, and `backend/pytest.ini`.
- Initialized Django 5.2.3 + DRF 3.16.0 modular monolith under `backend/` (`tuula_config` + `apps.common`, `accounts`, `organisations`, `properties`, `enquiries`, `tenancies`, `finance`, `operations`).
- Implemented canonical UUID models, integer-UGX constraints, partial unique published-listing-per-unit constraint, and initial migrations.
- Implemented `get_accessible_properties`, `activate_tenancy` (transactional overlap guard), `record_manual_payment` (idempotent + FIFO allocation + ordinary receipt), `reverse_payment`, and `compute_tenancy_balance`.
- Verified `manage.py migrate`, `manage.py makemigrations --check --dry-run`, and `pytest` (`4 passed`).

## 2026-12-16 — Stages 00–02: Audit, Requirements, UI/UX & Doc Consolidation
- Audited repository, created canonical `docs/UI_UX_GUIDELINES.md`, `docs/TESTING_STRATEGY.md`, `docs/RELEASE_NOTES.md`, `docs/ROLE_PERMISSION_MATRIX.md`, `docs/USER_JOURNEYS.md`, and consolidated duplicate markdown files.
