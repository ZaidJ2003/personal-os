# ADR 006 · OpenAPI-generated API client

**Context.** Browser and future Expo clients must follow the same contract.

**Alternatives.** Handwritten interfaces, OpenAPI generation, or a separate GraphQL schema.

**Decision.** Export a sorted OpenAPI document directly from the FastAPI app factory. Generate TypeScript with openapi-typescript and use openapi-fetch for requests. Commit both outputs and compare regenerated artifacts in CI.

**Trade-offs.** Route and response types share one source of truth with backend validation. Successful compilation does not validate third-party or malformed responses at runtime.

**Reconsider when.** External consumers require a versioned SDK, or runtime schema parsing becomes necessary at the client boundary.
