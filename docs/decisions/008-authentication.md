# ADR 008 · Provisional Clerk authentication

**Context.** v0.2 needs account isolation for personal tasks and goals. React and a future Expo app should authenticate against the same FastAPI boundary.

**Alternatives.** Clerk offers maintained React and Expo integrations. Supabase Auth can be attractive if the product consolidates on its platform. Self-managed OIDC offers control with more operational responsibility.

**Decision.** Adopt Clerk provisionally and validate React session acquisition and Expo token handling in an auth spike. Send short-lived bearer tokens to the API. Verify signature against cached trusted issuer JWKS, use an allowlisted algorithm, reject expired and premature tokens, validate issuer and configured audience, and apply Clerk’s authorized-party checks according to client type. Map the verified issuer and subject to an internal user ID. Require that ID in every user-scoped query and test cross-account access. [Clerk JWT verification](https://clerk.com/docs/guides/sessions/manual-jwt-verification) · [Clerk Expo token hook](https://clerk.com/docs/expo/reference/hooks/use-auth)

**Trade-offs.** Server-side authorization stays portable, while identity lifecycle, session policies and cost depend on Clerk. Its current Hobby plan offers up to 50,000 monthly retained users and fixed seven-day sessions, with MFA listed under Pro. Confirm the required MFA approach and plan before personal deployment. [Clerk pricing](https://clerk.com/pricing)

**Reconsider when.** The Expo spike, MFA requirements, provider terms, or ownership and portability requirements change. Implement third-party OAuth credential encryption and token rotation only when calendar integration starts.
