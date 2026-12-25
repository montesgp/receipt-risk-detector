# ADR 0005: The public demo sleeps when idle (Railway Serverless)

## Status

Accepted (2026-12-25). Removes the always-on cost described in
[ADR 0004](0004-single-public-demo-environment.md); the single `staging` environment stays.

## Context

The demo exists so people can try the product from a public link; it carries almost no traffic.
Usage metrics for 2026-12-19 to 2026-12-25 showed `api` memory flat at 0.90 GB and `web` at 0.10 GB
around the clock, with CPU near zero and about 0.01 GB of network per service. Railway bills memory and
CPU per minute while a container runs, so the bill came from idle time, not from use. The API
keeps its OCR and vision models in memory, and that memory was the cost driver.

Both services ran with Serverless (`sleepApplication`) off. The eager-warmup change
(`openspec/changes/archive/2026-09-06-eager-model-warmup/proposal.md`) assumed "Railway usage billing has
no sleep state; the container is billed either way". That assumption is wrong. A Railway service with
Serverless on sleeps after a few minutes without outbound traffic, its CPU and memory are not billed
while it sleeps, and the next inbound request wakes it.

## Decision

- Serverless is on for both `api` and `web`. It is a service-instance setting, recorded in
  [Environment and Secrets](../wiki/Environment-and-Secrets.md), because Railway ignores
  `railway.json` for services created after its Config as Code cutoff.
- The API keeps loading its models eagerly at startup. A woken process still answers its first
  request exactly like every later one, and `GET /health` answers only once the models are loaded.
- The web client handles the cold start. When an analysis fails before reaching the API, it
  sends an opaque probe to `GET /health`. If the host answers, the client polls `GET /health` for up
  to 120 seconds while showing a "waking up" note, then resubmits the file once. If the host does not
  answer, the client shows the usual connectivity error at once
  (`openspec/specs/receipt-analysis-web-client/spec.md`, "Sleeping API wake-up").
- The web client does not wake the API when a page loads. Only an analysis does, so crawlers and
  passing visitors do not keep the API awake.

## Consequences

- Idle cost is close to zero. Each visit pays for a few minutes of awake time.
- The first analysis after a quiet period is slow, because the container starts and the models
  load. Automation clients are told to poll `GET /health` and resubmit (`docs/API.md` §6).
- A redeploy is required after the setting changes, because it applies only to new containers.
- Railway's healthcheck does not keep a Serverless service awake. If anything else does (outbound
  traffic from the container), the saving disappears silently. Check the service status
  (`SLEEPING`) after changes that add outbound calls.
