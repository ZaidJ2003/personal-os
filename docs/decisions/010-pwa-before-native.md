# ADR 010 · PWA before native mobile

**Context.** The product needs a phone workflow early, with native voice and notifications in later releases.

**Alternatives.** Start Expo immediately, ship a web-only experience indefinitely, or validate mobile usage in the browser before investing in native clients.

**Decision.** Make v0.2 usable from mobile browsers, then add PWA installation and measured offline behavior. Introduce Expo after mobile needs and API boundaries stabilize. Reuse the generated HTTP contract.

**Trade-offs.** Early releases have one interface to maintain. OS-level interactions and some offline and background behaviors will have a later delivery date.

**Reconsider when.** Web constraints block sustained quick capture, notifications, or accessibility.
