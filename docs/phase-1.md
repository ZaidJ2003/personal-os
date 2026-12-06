# Phase 1 implementation proposal

## Requirements and acceptance

Ship a synthetic Today workspace that makes priorities, the schedule and items needing attention easy to scan on desktop and mobile. Provide a typed API, database readiness and a reproducible contributor workflow. The first authenticated task release follows separately.

## Architecture and repo layout

A React/Vite SPA reads FastAPI through a generated OpenAPI contract. FastAPI hosts a Python modular monolith. SQLAlchemy and Alembic own persistence in PostgreSQL. Begin with a status slice and a migration baseline. Add domain modules when behavior requires them. Run blocking database I/O through FastAPI sync handlers and bound the connection and statement wait times.

`apps/web` hosts the shell, `apps/api` owns HTTP and data infrastructure, and `packages/api-client` provides a generated contract and typed transport for web and later Expo. `packages/shared-types` and `apps/mobile` are reserved until they have consumers. `docs/decisions` records trade-offs. `infrastructure` and `.github/workflows` hold the delivery configuration.

## Dependencies and test plan

Use Node 22, npm workspaces, Python 3.11, uv and PostgreSQL 16 as the initially available supported majors. Use the npm and uv lockfiles. TypeScript stays on the supported 5.x peer range for OpenAPI generation. Use Vitest for interaction and client behavior, pytest for API/configuration, PostgreSQL integration tests for migration and readiness, and Playwright to exercise the running applications at desktop and phone sizes. CI should also check both languages, the generated contract and the production build.

## Hosting, authentication and delivery

Host the approved synthetic demo on Cloudflare Workers Static Assets and the API and PostgreSQL on Railway. Keep the API container and standard PostgreSQL portable. Clerk is the provisional identity provider for React and Expo. FastAPI verifies bearer tokens and scopes queries to an internal user ID before personal data can be stored. See ADRs 007 and 008 for deployment and identity trade-offs.

Keep main stable. Develop on short-lived branches and use conventional commits, reviewed PRs, passing checks and semver release notes. Public deployment requires explicit approval and uses a validated revision. Before personal use, prove tenant isolation and database restoration.

## Cost and unresolved decisions

Budget roughly USD 5–12/month for a low-traffic synthetic setup, assuming 0.4–0.8 GB aggregate RAM, 0.03–0.15 average vCPU, 1 GB disk and light egress. Railway Hobby starts at USD 5/month including usage credit. Cloudflare static assets can fit in its free tier. Domain fees, backups and later identity or monitoring upgrades are excluded. Confirm actual costs from dashboard measurements after approval. [Railway pricing](https://docs.railway.com/pricing) · [Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/)

Open decisions include the production domain, target backup recovery time, identity-provider plan after the auth spike, and Sentry rollout. Phase 1 assumes one personal workspace in the product concept, a synthetic demo in the public-facing code, and no upstream repository or provisioned service.
