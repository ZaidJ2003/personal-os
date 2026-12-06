# ADR 007 · Cloudflare Workers Static Assets and Railway

**Context.** The initial synthetic demo needs HTTPS and a low fixed cost with little infrastructure maintenance.

**Alternatives.** Cloudflare Pages, Workers Static Assets, an all-in-one platform, or AWS with Terraform. Cloudflare currently points new CLI-driven static sites at Workers Static Assets.

**Decision.** Host the Vite build on Workers Static Assets. Deploy the FastAPI Dockerfile and a private PostgreSQL service on Railway. Use Railway Infrastructure as Code and a one-off migration before each release. Restrict the manual production workflow to validated `main` revisions. [Cloudflare SPA configuration](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/) · [Railway IaC](https://docs.railway.com/infrastructure-as-code)

**Trade-offs.** Static delivery is inexpensive and the API image and database are portable. Two providers mean separate credentials and operating procedures. Railway billing is usage-based above the Hobby minimum. [Railway pricing](https://docs.railway.com/pricing)

**Reconsider when.** Recovery, residency, security requirements, or measured operating costs outweigh the current simplicity.
