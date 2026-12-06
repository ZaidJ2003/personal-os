# ADR 009 · Deterministic scheduling and AI-assisted intent

**Context.** A schedule must honor availability and commitments, while natural-language requests may be ambiguous.

**Alternatives.** Rules only, an unconstrained LLM planner, or deterministic planning with a structured AI intake layer.

**Decision.** Build deterministic priority and feasibility rules first. Later, validate structured OpenAI extraction against schemas and evaluate it against fixtures. Require approval before consequential writes. Consider OR-Tools once the current scheduler demonstrably struggles with real constraints.

**Trade-offs.** Schedule behavior stays reproducible and inspectable. Rule and fixture maintenance requires design effort, and low-confidence inputs may need clarification.

**Reconsider when.** Recorded schedule quality or solve times justify constraint programming.
