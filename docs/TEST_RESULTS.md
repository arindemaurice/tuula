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
