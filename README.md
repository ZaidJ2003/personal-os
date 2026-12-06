# Personal OS

Personal OS connects long-term goals with daily priorities and commitments. The synthetic workspace opens by default. The v0.2 private workspace adds an invite-only inbox, a persistent Today list, home-screen installation, and optional voice capture.

[Phase 1 proposal](docs/phase-1.md) · [Decisions](docs/decisions) · [Design research](docs/design.md) · [Deploy and roll back](infrastructure/README.md) · [v0.2 milestone](docs/next-release.md) · [Changelog](CHANGELOG.md)

## Run locally

Start Docker Desktop, then run from this repository:

```sh
cp .env.example .env
docker compose up --build -d --wait
```

Open [Personal OS](http://localhost:5173/) or [interactive API docs](http://localhost:8000/docs). Check [liveness](http://localhost:8000/health) and [database readiness](http://localhost:8000/ready). Compose starts PostgreSQL, runs the Alembic migration once, then starts the API. Host ports are loopback-only. `docker compose down` stops the stack and retains its named database volume. For frontend edits, `docker compose up --watch` syncs the source folders. Rebuild after changes to API source or environment values.

For host-side development, run `docker compose up -d db` from a stopped stack, then copy each app’s `.env.example` to `.env` inside that app. Use separate terminals:

```sh
# From the repository root
npm ci
npm run dev
```

```sh
# From the repository root
cd apps/api
uv sync --locked
uv run --locked alembic upgrade head
uv run --locked uvicorn app.main:create_app --factory --reload --log-config logging.json
```

### Enable the private workspace

For Compose, set the variables below in the ignored root `.env`. For host-side development, set the Vite variable in `apps/web/.env` and the API variables in `apps/api/.env`.

| Variable | Value |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Publishable key from your Clerk instance. The frontend opens the sample workspace when the key is empty. |
| `PERSONAL_OS_CLERK_ISSUER` | The Clerk token's exact HTTPS issuer, without a trailing slash. |
| `PERSONAL_OS_CLERK_ALLOWED_SUBJECTS` | JSON array of invited Clerk user IDs, for example `["user_example"]`. Configure your Clerk instance for invite-only sign-up as well. |
| `PERSONAL_OS_OPENAI_API_KEY` | Optional OpenAI API project key for the backend. Keep it out of all Vite variables. |
| `PERSONAL_OS_VOICE_MONTHLY_CLIPS` | Optional per-user allowance. The default is 120 clips per UTC calendar month. |

Use an exact frontend origin in the API's CORS settings and Clerk setup. After changing the configuration, recreate Compose services so they pick it up. Host-side voice processing requires `ffmpeg` on your PATH. Compose installs it in the API image.

On an HTTPS release, use **Add to Home Screen** from Safari or **Add to home screen → Install** in Chrome. Private data is fetched online. When recording is enabled, Personal OS converts a clip to at most 30 seconds of audio, sends it to OpenAI, and offers a transcript for review before saving. Audio is not stored by Personal OS. Review OpenAI provider data controls before enabling recordings with personal information.

If you change a published port, update any matching host-side database URL, frontend API URL and API CORS origin. The default PostgreSQL host port is 55432. Compose examples use a simple URL-safe local development password.

## Verify changes

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run api:generate
git diff --exit-code -- packages/api-client
```

```sh
cd apps/api
uv sync --locked
uv run --locked ruff check .
uv run --locked ruff format --check .
uv run --locked pyright
uv run --locked python -m pytest -m 'not integration'
```

The integration test upgrades and downgrades a disposable database. With the Compose database running, create it once:

```sh
docker compose exec -T db createdb -U personal_os personal_os_test
(cd apps/api && PERSONAL_OS_TEST_DATABASE_URL=postgresql://personal_os:local_personal_os_change_me@127.0.0.1:55432/personal_os_test uv run --locked python -m pytest)
```

Playwright builds the SPA, starts Vite preview and Uvicorn, and checks live database readiness. Keep PostgreSQL running and choose an unused API port if the Compose API is already up:

```sh
npx playwright install chromium
export PERSONAL_OS_DATABASE_URL=postgresql://personal_os:local_personal_os_change_me@127.0.0.1:55432/personal_os_test
(cd apps/api && uv run --locked alembic upgrade head)
E2E_API_PORT=8879 npm run test:e2e
```

Set `PERSONAL_OS_SCREENSHOT_DIR` to capture the Today screen during the browser tests.

## Repository

| Path | Responsibility |
| --- | --- |
| `apps/web` | React/Vite app, design tokens, theme, demo data and unit tests |
| `apps/api/app` | Settings, database engine, app factory and feature-oriented status module |
| `apps/api/migrations` | Alembic baseline and migration environment |
| `packages/api-client` | Exported OpenAPI JSON, generated TypeScript schema and typed client factory |
| `tests/e2e` | Playwright desktop and mobile scenarios |
| `.github/workflows` | CI and an approval-based production release workflow |
| `.railway`, `infrastructure` | Railway IaC, Cloudflare Wrangler and the deployment runbook |
| `docs` | Architecture, UX references, release scope and metrics |

Add `apps/mobile` and `packages/shared-types` when they have consumers. Goals, real calendar data, scheduling, analytics and native clients have future release milestones.

## Toolchain and review

Node 22.23.2, npm 10.9, Python 3.11, uv 0.13.13 and PostgreSQL 16 were selected for the initial environment. The lockfiles record exact direct and transitive versions. Key web libraries are React 19.3, Vite 8.4, Tailwind 4.3, React Router 7.18, TanStack Query 5.108, Motion 12.43 and Playwright 1.65. TypeScript 5.9 satisfies openapi-typescript’s v5 peer requirement. Backend versions include FastAPI 0.165, Pydantic 2.14, SQLAlchemy 2.0, Alembic 1.20 and psycopg 3.3.

Start with [the app factory](apps/api/app/main.py) and [status routes](apps/api/app/modules/status/routes.py). Follow readiness through SQLAlchemy, then trace the frontend query through the generated client. Review the [migration environment](apps/api/migrations/env.py), [sample data](apps/web/src/features/sample.ts), and [authentication ADR](docs/decisions/008-authentication.md) before introducing persistent user records.

## Scope and safeguards

The sample workspace uses synthetic data. The private API requires a verified Clerk session, matches the token's authorized party against configured origins, limits access to invited IDs and scopes every task query to the verified owner. API responses for private routes disable caching. The offline page contains no account data. Configure provider secrets, test live sign-in, and rehearse a database restore before storing personal data. Structured due-date extraction, calendar synchronization, Sentry and native mobile clients are future work.

Use short-lived `feat/*`, `fix/*`, `refactor/*` or `docs/*` branches, conventional commits, scoped issues and reviewed PRs. Require passing CI before merging. Publish semantic version tags and changelog entries for approved releases. Remote pushes, main merges, purchases and public deployments require approval.
