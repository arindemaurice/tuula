# Tuula Testing Strategy

**Scope:** Backend (Django/DRF), Website (Next.js/TypeScript), Mobile & Desktop (Flutter), Security, and End-to-End integration.

---

## 1. Test Pyramid & Mandatory Suites

1. **Backend Unit & Model Tests (`pytest` / Django `TestCase`):**
   - Foreign-key, unique, and partial-unique constraints (one published listing per unit).
   - Integer UGX monetary calculations, partial allocations, advance credits, reversals, and derived balances.
   - Transactional tenancy overlap prevention (`select_for_update` / exclusion checks).
2. **API Contract & Permission Tests (DRF `APIClient`):**
   - Authentication, refresh token rotation, logout revocation, rate limiting.
   - Horizontal (cross-organisation) and vertical (privilege escalation) IDOR tests on every private endpoint.
   - Mass-assignment protection (cannot set `verified`, `status=confirmed`, or `owner` via client payload).
   - File upload validation (magic bytes, size limits, EXIF stripping, private bucket signed URLs).
3. **Frontend & Client Tests:**
   - Next.js: TypeScript typecheck (`tsc --noEmit`), lint, component/integration tests, Playwright E2E for critical journeys.
   - Flutter: Unit tests (repositories/view models), widget tests, integration tests across Android/Windows/iOS.
4. **Security & Deployment Gates:**
   - `python manage.py check --deploy`
   - Dependency vulnerability scanning (`pip-audit`, `npm audit`) and secret scanning.
   - Non-destructive API security regression tests before every stage gate.
