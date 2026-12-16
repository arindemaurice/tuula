# Tuula Production & Pilot Operations Runbook (Stage 20)

## 1. Pilot Monitoring Checklist
Monitor daily during Kampala pilot:
- **Availability:** `GET /api/v1/health/live/` and `GET /api/v1/health/ready/` (PostgreSQL connectivity).
- **Auth & Security:** 401/403 spikes, `429` rate-limit triggers on `/auth/login/`, `/auth/register/`, and `/reports/`.
- **Trust & Safety:** Open `ListingReport` queue (`/api/v1/admin/reports/`) and appeal SLA.
- **Financial Integrity:** Manual payment idempotency errors, reversal audit events, and ordinary receipt sequence.
- **Database Health:** Neon PostgreSQL connection count, storage quota, and snapshot schedule.

## 2. Incident Management Workflow
All production incidents must be recorded in **GitHub Issues** with label `production-incident` and never silently patched:
- **SEV-1 (Critical):** Auth bypass, cross-tenant data exposure, financial corruption, or full outage. Immediate mitigation/rollback within 1 hour.
- **SEV-2 (High):** Core workflow broken (login, listing search, payment recording). Fix within 4 hours.
- **SEV-3 (Medium/Low):** Non-blocking UI or minor validation defect. Scheduled in next sprint.

## 3. Backup, Restore & Rollback
- **Database:** Create a Neon snapshot before every schema migration (`create_snapshot` or Neon Console). Roll back by restoring from snapshot or creating a recovery branch.
- **Application:** Roll back API/Web container to the previous tagged release image; never force-reverse destructive migrations without a tested forward-fix.
