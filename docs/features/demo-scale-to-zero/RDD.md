# RDD: Demo scale to zero

## Question

Can the Railway demo stop billing while idle, and what does a woken service look like to clients?

## Findings (2026-12-25)

- **Serverless is off by default.** Railway's Serverless setting (`sleepApplication`) is per service
  instance and off by default. Both demo services had it off. The Railway CLI 5.71
  `environment edit --service-config <svc> deploy.sleepApplication true` reported "No changes to
  apply", so the setting was applied with the GraphQL `serviceInstanceUpdate` mutation, followed by
  `railway redeploy` for each service.
- **When a service sleeps.** It sleeps after about 5 to 10 minutes without outbound packets. Inbound
  traffic wakes it, and the first request can hit a cold boot, including a `502`
  (docs.railway.com/deployments/serverless). The platform healthcheck runs only during deploy for
  Serverless services, so it does not keep them awake (docs.railway.com/deployments/healthchecks).
- **Usage before the change.** Over 7 days `api` used 0.90 GB of memory flat and `web` 0.10 GB, with CPU
  near zero. Billing was about 7.5 USD a month at list prices, almost all of it memory.
- **The earlier premise was wrong.** `openspec/changes/archive/2026-09-06-eager-model-warmup/proposal.md`
  says "Railway usage billing has no sleep state", which does not hold for Serverless.
- **Edge answers lack CORS headers.** A browser therefore sees a sleeping API as a `fetch` rejection.
  An opaque `no-cors` request still resolves when the edge answers, which separates "asleep" from
  "unreachable".

## Observed after enabling (2026-12-25)

- **Both services sleep.** They redeployed at 16:37 UTC-3 and both reported `SLEEPING` by 16:42, so
  the 30 s ICMP probes seen inside the containers do not prevent sleep.
- **Cold start is about 21 s.** A `GET /health` to the sleeping `api` was held by the edge and
  answered `200` after 21 s. That covers container start plus model load, with no `502`. The client's
  120 s wait leaves a wide margin.
