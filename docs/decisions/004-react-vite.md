# ADR 004 · React and Vite

**Context.** The primary application is an interactive workspace with static hosting and a separate Python API.

**Alternatives.** Next.js for server rendering and framework conventions, or React and Vite for a browser-only application.

**Decision.** Use Vite, React Router, TanStack Query, strict TypeScript, Tailwind, shadcn-style components and Motion. Keep theme tokens local and self-host fonts.

**Trade-offs.** Static delivery and local iteration stay simple. Routing fallback, metadata and server rendering become explicit product decisions.

**Reconsider when.** Indexable public content or request-time server rendering becomes a measurable requirement.
