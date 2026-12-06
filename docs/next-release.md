# v0.2 delivery and measurement

## First usable milestone

Start with Clerk sign-in across the browser layout, FastAPI bearer-token validation, and isolated task capture into a persistent inbox. Test with two accounts and check that each account can only list and modify its own records. Add keyboard-friendly task capture and a one-day plan once capture is reliable. The rest of v0.2 adds preferences, goals, weekly targets and recurring commitments.

Issue candidates for the first iteration:

1. Verify Clerk React and Expo integration and resolve the MFA plan.
2. Implement the authenticated principal and user ownership checks.
3. Persist task capture, edits and completion in the inbox.
4. Tie the Today view to a manually planned daily list.
5. Run a private backup restore rehearsal and ship the authenticated preview.

## Measures to establish

| Measure | Proposed evidence |
| --- | --- |
| Time to capture a task | Time from opening capture to confirmed save in explicit user testing |
| Daily and weekly planning time | Time to save a usable plan, with a defined start event and sample size |
| Task completion and goal adherence | Completed due items divided by planned items within a documented window |
| Schedule accuracy | Compare planned and actual time blocks using user-confirmed outcomes |
| Calendar synchronization | Monitor reconciliation runs, failures and event freshness |
| Intent extraction accuracy | Fixed, versioned evaluation set with per-field scores and failure cases |
| Actual use | Count active days and completed workflows, keeping content out of telemetry |
| Cloud costs and API performance | Monthly provider bills, error rate, latency percentiles and availability |

No product metrics baseline has been collected in Phase 1. Keep personal task text, calendar event details, and identifying account data out of analytics.
