# ADR 003 · FastAPI and Python

**Context.** The backend must expose a typed API today and later support scheduling and AI evaluations.

**Alternatives.** Spring Boot offers a mature JVM ecosystem and compile-time tooling. Django provides built-in admin and ORM. FastAPI provides Pydantic request/response schemas and first-class OpenAPI.

**Decision.** Use FastAPI with strict Pyright, typed models and pytest. Run the synchronous PostgreSQL probe in a sync handler. Use async I/O when concurrent network operations justify it.

**Trade-offs.** Python has an accessible ecosystem for future optimization and intent extraction. Runtime validation and type checks both need ongoing maintenance.

**Reconsider when.** Benchmarks or team ownership justify a different runtime or a specialized worker.
