# Tuula Test Results

**Last updated:** 2026-12-16 (Stage 03)

| Stage | Suite | Command | Result | Notes |
|---|---|---|---|---|
| 00 | Repository & Environment Audit | `git status`, `gh pr list`, `gh issue list` | Passed | Clean baseline verified |
| 01 | Requirements & Traceability | Manual specification cross-check | Passed | Role matrix, journeys, and ADRs aligned |
| 02 | UI/UX Guidelines | Manual design & state check | Passed | Light/dark tokens, WCAG AA, advertiser identity strip |
| 03 | Database & Data Integrity | `.\.venv\Scripts\pytest.exe` + `makemigrations --check --dry-run` | Passed (`4 passed in 9.97s`) | Phone norm, unique/partial-unique constraints, org/property isolation, tenancy overlap, partial payment + idempotency + reversal |
