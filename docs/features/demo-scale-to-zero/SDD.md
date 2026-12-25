# SDD: Demo scale to zero

Decision record: [ADR 0005](../../adr/0005-serverless-sleep-for-the-public-demo.md). Requirement:
`openspec/specs/receipt-analysis-web-client/spec.md`, "Sleeping API wake-up".

## Components

| Component | Change |
| --- | --- |
| Railway `api`, `web` (environment `staging`) | Serverless (`sleepApplication`) on; redeployed so new containers sleep |
| `apps/web/src/lib/api/client.ts` | `analyzeReceipt(file, options)` detects a sleeping API, waits for it to wake and resubmits once |
| `apps/web/src/lib/features/receipt-analysis/workspace.svelte.ts` | `waking` state, set while the client waits |
| `apps/web/src/lib/components/ProcessingStages.svelte` | `waking` prop shows the `processing.waking` note inside the live region |

## Cold-start flow

1. `POST /v1/receipts/analyze` fails with a network error, or with `502`/`503` without a
   `ProblemDetails` body. The API never returns those itself, so the edge sent them.
2. An opaque `fetch(GET /health, { mode: 'no-cors' })` tells "the host answers" (resolves) apart from
   "unreachable" (rejects). If it rejects, the client returns the original network failure.
3. `onWaking()` fires and the UI shows the note. The client polls `GET /health` every 2 s, with each
   request aborted at the 120 s deadline.
4. On `200` it resubmits the file once and returns that result. If the deadline passes, it returns
   the original network failure with the file preserved.

## Alternatives considered

- **Wake on page load or file selection.** Rejected: every crawler or passing visit would wake the
  API for several billed minutes.
- **Lazy model loading.** Rejected: it brings back the nondeterministic first-request timeouts that
  the eager-warmup change removed.
- **Moving `web` to GitHub Pages.** Not needed: an idle `web` service with Serverless on costs almost
  nothing, and moving it would change the CORS origin and the publishing pipeline.

## Operational behavior

The first analysis after a sleep waits for container start plus model load. Railway's healthcheck
does not keep a Serverless service awake. A service reported as `SLEEPING` is not billed for CPU or
memory.
