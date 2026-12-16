# Tuula Security Findings

**Last updated:** 2026-12-16 (Stage 18 Audit)

| Finding ID | Severity | Component | Description | Evidence / Retest | Status |
|---|---|---|---|---|---|
| `SEC-001` | High | `web/` (`postcss` via `next@15.5.31`) | `npm audit --omit=dev` reported 2 advisories in `postcss <= 8.5.22` (GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, etc.). | Upgraded to `next@16.5.2`; re-ran `npm audit --omit=dev` (`found 0 vulnerabilities`) and `tsc --noEmit && next build` (passed). | **Resolved** |
| `SEC-002` | Info | `backend/` (`drf_spectacular.W001`) | `manage.py check --deploy` reported 2 schema enum naming notices (`UnitTypeEnum`, `Channel17fEnum`) and **0** Django `security.W*` warnings under `DJANGO_ENV=production`. | Verified via `DJANGO_ENV=production manage.py check --deploy`. | **Accepted (Non-Security)** |
