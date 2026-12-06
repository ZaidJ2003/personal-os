# Personal OS

Personal OS connects long-term goals with daily priorities and commitments. v0.1 is the engineering foundation and a synthetic workspace preview. The Today view shows a focus, three sample priorities, a schedule, and items awaiting review. Priority completion lasts for the current page session. The theme preference stays in the browser.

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

Add `apps/mobile` and `packages/shared-types` when they have consumers. Auth, tasks, goals, real calendar data, scheduling, AI, analytics and the PWA all have future release milestones.

## Toolchain and review

Node 22.23.2, npm 10.9, Python 3.11, uv 0.13.13 and PostgreSQL 16 were selected for the initial environment. The lockfiles record exact direct and transitive versions. Key web libraries are React 19.3, Vite 8.4, Tailwind 4.3, React Router 7.18, TanStack Query 5.108, Motion 12.43 and Playwright 1.65. TypeScript 5.9 satisfies openapi-typescript’s v5 peer requirement. Backend versions include FastAPI 0.165, Pydantic 2.14, SQLAlchemy 2.0, Alembic 1.20 and psycopg 3.3.

Start with [the app factory](apps/api/app/main.py) and [status routes](apps/api/app/modules/status/routes.py). Follow readiness through SQLAlchemy, then trace the frontend query through the generated client. Review the [migration environment](apps/api/migrations/env.py), [sample data](apps/web/src/features/sample.ts), and [authentication ADR](docs/decisions/008-authentication.md) before introducing persistent user records.

## Scope and safeguards

Only synthetic data ships in the UI. The database stores the migration revision. The API validates exact CORS origins, returns generic health and readiness responses, and hides generated docs in production. No user sessions, user data models, Google OAuth credentials, or write endpoints exist in this release. Before storing personal data, implement authorization and cross-user tests, configure provider secrets and backup restoration, and review logging and retention. Sentry, product analytics and alerting await a release with operational traffic.

Use short-lived `feat/*`, `fix/*`, `refactor/*` or `docs/*` branches, conventional commits, scoped issues and reviewed PRs. Require passing CI before merging. Publish semantic version tags and changelog entries for approved releases. Remote pushes, main merges, purchases and public deployments require approval.
