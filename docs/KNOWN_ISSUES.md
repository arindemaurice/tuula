# Tuula Known Issues

| ID | Area | Description | Status | Notes |
|---|---|---|---|---|
| ENV-001 | Local Environment | `docker` is not installed/available in PATH | Open | Using local SQLite fallback for sandbox unit tests; PostgreSQL via `DATABASE_URL` supported |
| ENV-002 | Local Environment | `npm.ps1` blocked by PowerShell `AuthorizationManager` policy | Open | Use `npm.cmd` or `cmd /c npm` when setting up Next.js |
| ENV-003 | Local Environment | `flutter` returned `Access is denied` in sandbox | Open | Verify Flutter SDK path/permissions before Stage 16 |
| REPO-001 | Repository Hygiene | No `.gitignore` file exists yet | Resolved | Added `.gitignore` in Stage 03 |
