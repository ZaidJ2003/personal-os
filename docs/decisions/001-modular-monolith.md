# ADR 001 · Modular monolith

**Context.** One initial user and a small team need independently understandable features and simple deployment.

**Alternatives.** A single unstructured backend, separately deployed services, or a modular monolith.

**Decision.** Use one FastAPI process and PostgreSQL database, organized by feature. The status slice is the first module. Add users, tasks, goals, calendar, scheduling, intelligence and analytics as their use cases arrive.

**Trade-offs.** Local transactions and one deploy simplify ownership. Modules must preserve their own interfaces because a shared process makes accidental coupling easy.

**Reconsider when.** A measured workload needs independent scaling, isolation or a separate deployment cadence.
