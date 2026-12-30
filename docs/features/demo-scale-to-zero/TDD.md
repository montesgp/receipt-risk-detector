# TDD: Demo scale to zero

## Acceptance mapping

| Scenario ("Sleeping API wake-up") | Test |
| --- | --- |
| A sleeping API is woken and the receipt is analyzed | `tests/unit/client.test.ts` › "wakes a sleeping API and resubmits the receipt once"; "treats a readable 502 or 503 edge response as a cold start"; `tests/unit/workspace.test.ts` › "shows the waking state while the API wakes up, then the result"; `tests/e2e/upload-to-result.spec.ts` › "a sleeping API is woken up and the receipt is analyzed once it answers" |
| An unreachable API still shows the connectivity state at once | `client.test.ts` › "reports a network failure without waiting when the host does not answer at all"; e2e › "a connectivity failure renders a distinct service-unavailable state, never a result" (now also aborts `/health`) |
| An API that never wakes ends in the connectivity state | `client.test.ts` › "reports a network failure when the API does not wake before the deadline" |
| A slow analysis explains a possible cold start | `workspace.test.ts` › "shows the waking note when the analysis takes longer than the slow threshold"; "never shows the waking note for a fast analysis" |
| Waking note is announced and absent otherwise | `tests/unit/ProcessingStages.test.ts` › "announces that the sleeping service is waking up"; "does not mention waking up during a normal analysis" |

## Existing behavior kept

The earlier `analyzeReceipt` and workspace tests run unchanged: status mapping, `Retry-After`,
`malformed` for a `500`, client-side validation without `fetch`, and a plain network failure. In those
tests every `fetch` rejects, so the probe fails too and the result stays `network`. The i18n
key-parity and literal-audit tests cover the new `processing.waking` key in both locales.

## Risks

- **False positive:** a real outage whose edge still answers makes the client wait up to 120 s before
  it shows the connectivity error. This is accepted for a demo.
- **False negative:** an edge answer that is neither a network error nor a bare `502`/`503` is
  reported as before, without the wait.

## Deployment check (manual)

After the redeploy, both Railway services must report `SLEEPING` after the idle period. Their memory
metrics must drop to zero while asleep, and the first analysis on the live demo must return a result
after waking.
