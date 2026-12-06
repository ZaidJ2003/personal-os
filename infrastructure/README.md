# Deploy Personal OS

Provision environments and release only after approval. The default release contains fixed sample data. The private release enables Clerk sign-in and can optionally enable OpenAI transcription. Use separate provider environments and secrets for preview and production.

## Provision Railway

1. Create a Railway project named `personal-os` with a `production` environment. Use the current Railway CLI and run `npm ci` from the repository root.
2. From the root, sign in with `railway login`, link the intended project and environment with `railway link`, inspect `railway config plan`, and run `railway config apply`. The [Railway IaC file](../.railway/railway.ts) creates an API and a private PostgreSQL service with Railway's default PostgreSQL image. Confirm the PostgreSQL version in Railway. Local development and CI use PostgreSQL 16.
3. In the API service, set `PERSONAL_OS_CORS_ORIGINS` to a JSON list such as `["https://personal-os.YOUR-SUBDOMAIN.workers.dev"]`. Use the exact Workers or custom-domain origin without a trailing slash. The IaC configuration links the internal database URL, runs `alembic upgrade head` before rollout, and checks `/ready`. Leave the API source disconnected from GitHub so changes go through the release workflow.
4. Generate a public HTTPS domain on the API service in Railway’s Networking settings. Set the target port to 8000 if Railway asks for one, and set the API service variable `PORT=8000` to match it. Keep PostgreSQL private. On Railway Free, set `PERSONAL_OS_DATABASE_POOLING=false` in the API service so idle pooled connections do not hold the database awake. Expect cold starts. Create an environment-scoped Railway Project Token in the project settings.
5. Before a first personal-data deployment, verify backups by restoring an encrypted backup into a different private instance, checking migrated tables and app access, and documenting restore time and retention. The synthetic release is reproducible from source and contains no user records.

[Railway CLI deployment](https://docs.railway.com/cli/deploying) · [Railway configuration](https://docs.railway.com/infrastructure-as-code)

## Set up Cloudflare and GitHub

1. Find your Cloudflare Workers subdomain in Workers & Pages, or configure your intended custom domain. The default Worker name is `personal-os` in [Wrangler configuration](wrangler.toml). Provision a scoped Cloudflare API token with Workers Scripts Edit for the target account.
2. Create the GitHub Actions environment `production`. Restrict it to `main`. Configure required reviewers where your GitHub plan supports them. Protect `main` with the CI checks `web` and `api-and-browser`.
3. Set GitHub environment variables `API_URL` to the Railway HTTPS origin, `WEB_ORIGIN` to the Cloudflare HTTPS origin, and `CLOUDFLARE_ACCOUNT_ID` to the target account ID. Add environment secrets `RAILWAY_TOKEN` and `CLOUDFLARE_API_TOKEN`.
4. From an approved `main` revision, run **Actions → Deploy Personal OS → Run workflow** with the private workspace option off. It reruns CI on that revision, builds the static assets with the production URL, uploads the API Docker context, checks readiness and CORS, then publishes the static assets.
5. Verify the public `/ready` response is `{"status":"ready"}`, the web header reads **API connected**, and directly loading `/calendar` returns the SPA and shows the sample schedule.

[Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/) · [Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/workers/)

## Enable the private workspace

1. Configure a production Clerk instance for the web origin and invite your account. Record the exact HTTPS token issuer and your Clerk user ID.
2. In the Railway API service, set `PERSONAL_OS_CLERK_ISSUER` and `PERSONAL_OS_CLERK_ALLOWED_SUBJECTS` as documented in the [README](../README.md). Use the same web origin for CORS and Clerk. Set `PERSONAL_OS_OPENAI_API_KEY` there to enable recording, and optionally set `PERSONAL_OS_VOICE_MONTHLY_CLIPS`. Keep the OpenAI key in Railway.
3. Add the production Clerk publishable key as the GitHub environment variable `CLERK_PUBLISHABLE_KEY`. Run **Deploy Personal OS** with `private_workspace` enabled. The release rejects a missing or development publishable key. The default demo does not load Clerk.
4. Check from an actual phone that the sign-in screen appears, the invited account can capture and complete a task, and the signed-out browser is blocked. Check that a task created on the phone appears on desktop, that Apple or Chrome home-screen installation works, and that your recording permission and a short test clip behave as expected.
5. Restore a database snapshot into an isolated environment and verify access before storing important data. Keep the demo and any fixtures synthetic.

Without a linked GitHub remote, an approved manual demo release can upload the API from a reviewed checkout with `railway up apps/api --path-as-root --service api`. After the API readiness and CORS checks pass, build with the Railway origin in `VITE_API_URL` and publish the assets with `npx wrangler deploy --config infrastructure/wrangler.toml`. Both CLIs require an authenticated account and the target projects. The GitHub workflow is the normal path for repeatable releases.

## Rollback and operational costs

If the web deploy fails after an API release, fix or roll back from the respective deployment history. Check migration compatibility before rolling back the API. Use a forward fix for schema changes when possible. Verify readiness and browser connectivity after any rollback.

Plan on about **USD 5–12/month** for a low-traffic demo. Workers serves static asset requests for free within the platform limits. Railway Hobby’s USD 5 minimum includes usage credit. As an example, 0.6 GB average RAM, 0.05 average vCPU, 1 GB storage and 1 GB egress total about USD 7.20/month. Real costs depend on usage. Custom domains, backups, monitoring upgrades and paid auth options are outside this estimate. [Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [Railway pricing](https://docs.railway.com/pricing)
