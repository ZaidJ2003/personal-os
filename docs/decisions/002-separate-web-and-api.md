# ADR 002 · Separate frontend and backend

**Context.** The product needs a browser UI today and a future mobile client.

**Alternatives.** Serve the UI inside Python, combine server-rendered routes and API logic in a single web framework, or keep a separately built SPA and an HTTP API.

**Decision.** Build and ship `apps/web` and `apps/api` from one repository. Share the OpenAPI contract across the HTTP boundary.

**Trade-offs.** Clients and hosting can evolve independently. Deployments must coordinate compatible API changes and configure CORS and two origins.

**Reconsider when.** Server-side rendering becomes a requirement, or same-origin delivery materially improves security or operation.
