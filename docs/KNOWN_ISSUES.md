# Tuula Known Issues

No application code exists yet. Environment and process items identified during Stage 0:

| ID | Area | Description | Status | Notes |
|---|---|---|---|---|
| ENV-001 | Local Environment | `docker` is not installed/available in PATH | Open | Needed for local PostgreSQL/object-storage containers or use local/managed PostgreSQL in Stage 3 |
| ENV-002 | Local Environment | `npm.ps1` blocked by PowerShell `AuthorizationManager` policy | Open | Use `npm.cmd` or `cmd /c npm` when setting up Next.js in Stage 2+ |
| ENV-003 | Local Environment | `flutter` returned `Access is denied` in sandbox | Open | Verify Flutter SDK path/permissions before Stage 16 |
| REPO-001 | Repository Hygiene | No `.gitignore` file exists yet | Open | Must be added before any code, `.env`, or dependency artifacts are created |
