# Personal OS mobile release plan

The current v0.1 is a synthetic demo. The first private mobile milestone is a home-screen app that signs you in, saves tasks across phone and desktop, and can turn a short recording into a task for your review.

| Order | Deliverable | Acceptance |
| --- | --- | --- |
| 1 | HTTPS hosting | Deploy the synthetic v0.1 to Cloudflare Workers Static Assets with FastAPI and private PostgreSQL on Railway. Verify readiness, exact browser origin, direct routing and rollback. Use the release workflow after the remote repository and provider projects are configured. |
| 2 | Private inbox and Today | Add invite-only Clerk sign-in and server-side bearer-token verification. Use internal user IDs for every task query. Capture, edit and complete tasks and manually move them into Today. Verify phone-to-desktop sync, cross-account isolation and a database restore. |
| 3 | Home-screen app | Add a manifest and icons, make capture easy to reach on a phone, and test Safari on iOS and Chrome on Android. Cache only public static assets if adding a service worker. Keep private responses out of the cache and show a clear offline state. |
| 4 | Voice task capture | Record a short clip on demand, transcribe it, propose a task for review, then save through the existing task API. Test microphone denial, silence, interrupted recording, invalid audio, flaky uploads and duplicate retries on real phones. |
| 5 | Daily-use beta | Use the app for at least one week. Track time to capture and plan, draft correction rate and OpenAI usage. Put goals and weekly targets next, then calendar and scheduling. Revisit Expo once browser limits block a workflow you use. |

[Deployment runbook](../infrastructure/README.md) · [Authentication ADR](decisions/008-authentication.md)

The private workspace, home-screen files, and transcript review are implemented locally. The launch gates are provisioned hosting, live Clerk and OpenAI configuration, validation on physical devices, and a backup restore rehearsal. Structured date extraction remains a follow-up behind a transcript quality evaluation.

## Voice implementation

- Make keyboard dictation into the fast text inbox available with the first authenticated release. For in-app recording, use a single tap to start and a single tap to stop with a visible recording state and a 30-second limit. Choose a MIME type supported by the browser and accept validated WebM and MP4/M4A at the API. The site currently blocks microphone access. Update the deployed permissions policy to allow the app’s own origin and verify it over HTTPS.
- Send the clip to an authenticated FastAPI endpoint. Keep the OpenAI credential server-side, bound upload size and timeout, and discard audio after processing. Avoid logging audio or transcript text. Set per-user request limits and a monthly audio quota enforced by the app.
- Use OpenAI `gpt-transcribe` for a completed clip. Populate an editable title from the transcript as the fallback. Add GPT-6 Luna Structured Outputs for title and optional due date when evaluation shows it improves capture. Give the parser the user's timezone and current date, keep ambiguous dates empty, and validate the draft server-side. Send only the text needed for that draft. Explain that recordings are sent to OpenAI for transcription, and confirm provider data controls before personal use.
- Show the editable draft before saving. Save through the same task endpoint as typed capture and deduplicate repeated saves using an idempotency key. Keep failed or refused requests recoverable through editable text.
- Evaluate with short clips for names, background noise, relative dates, silence and conflicting instructions. Compare transcript-only capture with structured drafts. Measure latency and actual usage before expanding scope.

[OpenAI transcription guide](https://developers.openai.com/api/docs/guides/transcription) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data)

## Operating estimates

At 10 recordings a day averaging 15 seconds over 30 days, audio totals 75 minutes. At the published $0.0045 per minute, transcription is about $0.34 per month. At 300 text extractions with an illustrative 500 input and 200 billed output tokens each, GPT-6 Luna adds about $0.05 per month at its published $0.10 input and $0.50 output per million tokens. Budget about $0.38 per month for this example before retries. Supporting 300 recordings requires raising the default 120-clip monthly app quota. Hosting is separate. The Railway Hobby plus Cloudflare estimate is $5–12 per month. Try Railway Free for the synthetic demo if cold starts are acceptable. It includes $5 of monthly usage without a card, and services stop for the rest of the billing cycle if that allowance runs out.

[GPT-Transcribe pricing](https://developers.openai.com/api/docs/models/gpt-transcribe) · [GPT-6 Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Railway pricing](https://docs.railway.com/pricing) · [Railway Free](https://docs.railway.com/pricing/free-plan)

## Install on a phone

Open the deployed HTTPS URL. On iPhone, use Safari's Share menu, choose **Add to Home Screen**, and turn on **Open as Web App**. On Android, open the Chrome menu and choose **Add to home screen → Install** when the site meets Chrome's install criteria.

[Apple guide](https://support.apple.com/guide/iphone/iphea86e5236/ios) · [Chrome guide](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)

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
