# Deploy the synthetic demo

Provision environments and release only after approval. The public interface contains fixed sample data. Create separate projects or environments for preview and production. Phase 1 uses no Clerk, Google, OpenAI or Sentry credentials.

## Provision Railway

1. Create a Railway project named `personal-os` with a `production` environment. Use the current Railway CLI and run `npm ci` from the repository root.
2. From the root, sign in with `railway login`, link the intended project and environment with `railway link`, inspect `railway config plan`, and run `railway config apply`. The [Railway IaC file](../.railway/railway.ts) creates an API and a private PostgreSQL service with Railway's default PostgreSQL image. Confirm the PostgreSQL version in Railway. Local development and CI use PostgreSQL 16.
3. In the API service, set `PERSONAL_OS_CORS_ORIGINS` to a JSON list such as `["https://personal-os.YOUR-SUBDOMAIN.workers.dev"]`. Use the exact Workers or custom-domain origin without a trailing slash. The IaC configuration links the internal database URL, runs `alembic upgrade head` before rollout, and checks `/ready`. Leave the API source disconnected from GitHub so changes go through the release workflow.
4. Generate a public HTTPS domain on the API service in Railway’s Networking settings. Set the target port to 8000 if Railway asks for one, and set the API service variable `PORT=8000` to match it. Keep PostgreSQL private. Create an environment-scoped Railway Project Token in the project settings.
5. Before a first personal-data deployment, verify backups by restoring an encrypted backup into a different private instance, checking migrated tables and app access, and documenting restore time and retention. The synthetic release is reproducible from source and contains no user records.

[Railway CLI deployment](https://docs.railway.com/cli/deploying) · [Railway configuration](https://docs.railway.com/infrastructure-as-code)

## Set up Cloudflare and GitHub

1. Find your Cloudflare Workers subdomain in Workers & Pages, or configure your intended custom domain. The default Worker name is `personal-os` in [Wrangler configuration](wrangler.toml). Provision a scoped Cloudflare API token with Workers Scripts Edit for the target account.
2. Create the GitHub Actions environment `production`. Restrict it to `main`. Configure required reviewers where your GitHub plan supports them. Protect `main` with the CI checks `web` and `api-and-browser`.
3. Set GitHub environment variables `API_URL` to the Railway HTTPS origin, `WEB_ORIGIN` to the Cloudflare HTTPS origin, and `CLOUDFLARE_ACCOUNT_ID` to the target account ID. Add environment secrets `RAILWAY_TOKEN` and `CLOUDFLARE_API_TOKEN`.
4. From an approved `main` revision, run **Actions → Deploy synthetic demo → Run workflow**. It reruns CI on that revision, builds the static assets with the production URL, uploads the API Docker context, checks readiness and CORS, then publishes the static assets.
5. Verify the public `/ready` response is `{"status":"ready"}`, the web header reads **API connected**, and directly loading `/calendar` returns the SPA and shows the sample schedule.

[Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/) · [Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/workers/)

## Rollback and operational costs

If the web deploy fails after an API release, fix or roll back from the respective deployment history. Check migration compatibility before rolling back the API. Use a forward fix for schema changes when possible. Verify readiness and browser connectivity after any rollback.

Plan on about **USD 5–12/month** for a low-traffic demo. Workers serves static asset requests for free within the platform limits. Railway Hobby’s USD 5 minimum includes usage credit. As an example, 0.6 GB average RAM, 0.05 average vCPU, 1 GB storage and 1 GB egress total about USD 7.20/month. Real costs depend on usage. Custom domains, backups, monitoring upgrades and paid auth options are outside this estimate. [Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [Railway pricing](https://docs.railway.com/pricing)
