# Tuula Deployment Architecture

**Status:** Proposed hosting plan; provider compatibility and account limits must be rechecked at deployment time  
**Primary objective:** Start with a low-cost development/demo deployment while keeping migration straightforward  
**Important:** Free-tier infrastructure is not the production reliability target.

## 1. Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Daily development and automated tests | Synthetic fixtures |
| Development | Shared integration testing | Synthetic/test data only |
| Staging | Release candidate and end-to-end testing | Synthetic or carefully anonymised data |
| Production | Real pilot users | Real data, restricted access and backup policy |

Each environment has separate database, storage bucket, credentials, secrets and allowed origins. Never use production credentials locally or copy real tenant documents into development.

## 2. Recommended initial provider layout

| Component | Initial option | Notes |
|---|---|---|
| Website | Cloudflare Workers for Next.js after adapter validation; static Pages only for a deliberately static build | Cloudflare's current Next.js guide recommends vinext for new Workers projects, but it is beta. Run compatibility checks and test required SSR, routing, caching and image features before committing. |
| Django API | Render Free for prototype/demo only | Sleeps after 15 minutes idle; wake-up can take about a minute; local filesystem is ephemeral. |
| PostgreSQL | Supabase Free for development/demo | 500 MB database, 1 GB storage, 5 GB egress and pause after one week inactivity; free plan has no automatic backups. |
| File storage | Supabase Storage initially, with separate public and private buckets | Keep private documents private; use signed URLs and metadata records. |
| Source control | GitHub | Pull requests, protected main branch and CI checks. |
| Local services | Docker Compose + local PostgreSQL | Reproducible development; Redis/worker can be added when needed. |

Official plan details change. Verify limits and terms before each deployment. Free plans may be unsuitable for commercial production or real sensitive data.

## 3. Important hosting corrections

### Render
Render Free web services spin down after 15 minutes without inbound traffic and take about a minute to wake. Their filesystem is ephemeral. Free Render PostgreSQL expires after 30 days. Therefore:
- Do not store uploads on the API filesystem.
- Do not use Render Free Postgres as Tuula's durable database.
- Do not promise instant availability or production uptime on the free API service.

### Supabase
Supabase Free projects pause after one week of inactivity and include no automatic backups. Therefore:
- Use it for development/demo data initially.
- Export database backups before significant schema/data changes.
- Test restoration.
- Do not use it as the only copy of critical pilot records.
- Upgrade or move to a managed database with suitable backup/restore guarantees before relying on real customer data.

### Cloudflare
Cloudflare's Next.js-on-Workers guidance currently recommends vinext for new applications and identifies it as beta. Validate compatibility before deployment. If the initial website is static-only, Pages can host static assets, but a property marketplace may need server rendering and dynamic route handling. Do not assume a static export provides full Next.js server features.

## 4. Application deployment

### Django API
- Build from a pinned Python dependency lock/requirements file.
- Run migrations as a controlled release step, not concurrently in every web worker.
- Use a production WSGI/ASGI server, never Django `runserver`.
- Set `DEBUG=False`, `ALLOWED_HOSTS`, secure proxy/HTTPS settings, allowed CORS origins and secure secret values.
- Add liveness and readiness endpoints.
- Send logs to provider logs with request IDs and redaction.
- Set database connection limits/pooling appropriate to the selected provider.

### Website
- Build and deploy from the GitHub repository.
- Configure API base URL per environment.
- Never include server secrets in `NEXT_PUBLIC_*` variables.
- Configure caching so private responses and authenticated pages are not shared.
- Test listing SEO, metadata, image delivery, redirects and authentication callbacks on the actual Workers runtime.

### Flutter apps
- Build Android and Windows locally/CI using Flutter SDK.
- iOS release signing/build requires macOS and Xcode access or a suitable cloud build service.
- Store signing keys and certificates in protected CI secrets.
- Mobile builds target the same environment-specific API.

## 5. Local development

Use Docker Compose for PostgreSQL and the Django API dependencies. A local object-storage adapter or emulator should make uploads testable without using production buckets.

Suggested local services:
- `web`: Next.js development server.
- `api`: Django development server.
- `db`: PostgreSQL.
- `storage`: local object-storage emulator or development filesystem adapter.
- `redis` and `worker`: optional profile, added when background jobs are implemented.

The local setup must start with one documented command and include migrations plus synthetic seed data.

## 6. Secrets and configuration

- Commit `.env.example` with variable names and safe placeholders only.
- Ignore all actual `.env` files.
- Store secrets in the hosting provider's secret/environment manager.
- Rotate any secret that has ever been committed or shared.
- Keep separate secrets for local, development, staging and production.
- Do not place database credentials, Django secret key, storage service-role key or payment-provider secret in browser/mobile bundles.

Expected configuration categories:
- Django secret key and environment mode.
- Database connection URL and SSL options.
- Allowed hosts, CORS and CSRF origins.
- Storage endpoint, bucket names and server-side credentials.
- Email/SMS provider configuration.
- Payment provider credentials only when integrations are approved.
- Logging and monitoring DSNs.

## 7. CI/CD release pipeline

1. Pull request opened.
2. Formatting, linting, type checks and unit tests.
3. Django checks and migration consistency check.
4. API permission and integration tests.
5. Frontend build and tests.
6. Dependency and secret scanning.
7. Deploy to development/staging after merge.
8. Run smoke tests and migration checks.
9. Promote to production only after approval, backup and rollback review.

Never automatically run destructive data migrations as an unreviewed side effect of a frontend deployment.

## 8. Backup and recovery

Before any real pilot:
- select a database plan with a documented backup and recovery capability;
- schedule encrypted logical backups independent of the database provider where feasible;
- back up object storage or enable versioning/replication as appropriate;
- define retention, access control and encryption;
- test restoring both database and files;
- document recovery point objective (RPO) and recovery time objective (RTO);
- maintain a rollback procedure for application releases and a forward-fix plan for schema migrations.

A backup that has never been restored is only a comforting file.

## 9. Scaling and migration path

When usage or reliability requires it:
1. Move the Django API to an always-on paid container/service.
2. Move PostgreSQL to a managed plan with automated backups, point-in-time recovery where needed, monitoring and adequate connection limits.
3. Move file storage to a durable object-storage plan with lifecycle and backup controls.
4. Add a managed Redis/queue service and dedicated worker for reminders, notifications and reconciliation.
5. Add error monitoring, uptime monitoring, centralised logs and alerting.
6. Add read replicas, search infrastructure or service separation only after measuring bottlenecks.

Keep standard PostgreSQL and S3-compatible storage interfaces to avoid unnecessary provider lock-in.

## 10. Pre-deployment checklist

- [ ] Separate environment resources and credentials.
- [ ] No secrets in Git history or client bundles.
- [ ] Django `check --deploy` passes.
- [ ] HTTPS, CORS, CSRF, allowed hosts and secure cookies configured.
- [ ] Migrations reviewed and applied once.
- [ ] Health/readiness checks pass.
- [ ] Database and storage access tested.
- [ ] Private files cannot be accessed anonymously.
- [ ] Backups and restore test documented.
- [ ] Logs redact secrets and personal data.
- [ ] Free-tier sleep, quota, pause and expiry limitations are disclosed.
- [ ] Smoke tests cover registration, listing publication and public discovery.

## 11. Official provider references

- Render free services: https://render.com/docs/free
- Supabase pricing and limits: https://supabase.com/pricing
- Cloudflare Next.js on Workers: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Django deployment checklist: https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/
