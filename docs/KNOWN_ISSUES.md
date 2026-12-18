# Tuula Known Issues

| ID | Area | Description | Status | Notes |
|---|---|---|---|---|
| ENV-001 | Local Environment | `docker` is not installed/available in PATH | Open | Using local SQLite fallback for sandbox unit tests; PostgreSQL via `DATABASE_URL` supported |
| ENV-002 | Local Environment | `npm.ps1` blocked by PowerShell `AuthorizationManager` policy | Open | Use `npm.cmd` or `cmd /c npm` when setting up Next.js |
| ENV-003 | Local Environment | `flutter` returned `Access is denied` in sandbox | Open | Verify Flutter SDK path/permissions before Stage 16 |
| REPO-001 | Repository Hygiene | No `.gitignore` file exists yet | Resolved | Added `.gitignore` in Stage 03; added `passwords.md`/`password.md` ignore rules on 2026-12-18 |
| BUG-01–04 | Backend & Web Workspaces | `?mine=1` ignored on listings, missing `UserProfile` guard, UI list unwrapping & payload mismatches (`net_paid`, `read_at`, charges, payments, expenses, grants, agreements), missing direct `POST /tenancies/`, and overlap check skipped `renewed` tenancies | Resolved | Fixed across backend & web (`Issue #25`); verified via `30/30` pytest & `next build` |
| INFRA-001 | Render Staging Storage | `STORAGE_BACKEND=local` uses ephemeral Render disk for user-uploaded photos/docs | Open (To Be Fixed) | Tracked in GitHub Issue `#20` — switch to S3-compatible storage before real pilot uploads |
| REL-001 | Pre-Pilot Release Gates | Playwright E2E, load testing, macOS iOS signing, and Uganda legal/PDPO/EFRIS review | Open (To Be Fixed) | Tracked in GitHub Issue `#21` |
