# Environment and Secrets

## Principles

- No secret is ever committed, pasted into an issue, or included in a PR body.
- MVP 1 has no database and no durable receipt storage — there is no persistence credential.
- MVP 1 has no API access token; deployments enforce file-size limits, timeouts and rate
  limiting instead. See
  [docs/API.md](https://github.com/montesgp/receipt-risk-detector/blob/main/docs/API.md).

## Environments

| Environment | Branch | Host |
|-------------|--------|------|
| staging (public demo) | `main` | Railway project `receipt-risk-detector` |

Public link: <https://montesgp.github.io/receipt-risk-detector/>, a redirect served from the
`gh-pages` branch. When the demo's Railway domain changes, update the URL in that branch's
`index.html`; shared links keep working.

`dev` is not deployed. Rationale:
[ADR 0001](https://github.com/montesgp/receipt-risk-detector/blob/main/docs/adr/0001-railway-as-deployment-target.md)
and [ADR 0004](https://github.com/montesgp/receipt-risk-detector/blob/main/docs/adr/0004-single-public-demo-environment.md).

### Railway service settings

Railway ignores `apps/*/railway.json` for services created after its Config as Code cutoff
(2026-12-01), so these settings live on each service instance. Root Directory stays empty: both
Dockerfiles expect the repository root as build context.

| Setting | `api` | `web` |
|---------|-------|-------|
| Deploy | GitHub Actions `railway up` from `main` (no Railway GitHub trigger) | same |
| Dockerfile path | `apps/api/Dockerfile` | `apps/web/Dockerfile` |
| Changed paths that deploy (CI `deploy-plan`) | `apps/api/**` | `apps/web/**` |
| Railway watch paths | empty: Railway would mark CLI uploads `SKIPPED` | empty |
| Healthcheck | `/health`, 180 s (models load at startup) | `/`, 60 s |
| Restart policy | on failure, 3 retries | on failure, 3 retries |
| Serverless (app sleeping) | on | on |
| Public domain | Railway domain, port 8000 | Railway domain, port 3000 |

Serverless keeps the idle cost near zero: each service sleeps after a few minutes without outbound
traffic and wakes on the next request. The first analysis after a sleep waits for the API to start and
load its models; the web client shows a "waking up" note meanwhile. Rationale:
[ADR 0005](https://github.com/montesgp/receipt-risk-detector/blob/main/docs/adr/0005-serverless-sleep-for-the-public-demo.md).
A redeploy is needed after changing this setting, because it applies only to new containers.

| Service | Variable | Value |
|---------|----------|-------|
| `api` | `PORT` | `8000` (the image listens on 8000) |
| `api` | `RECEIPT_RISK_CORS_ALLOWED_ORIGINS` | `https://${{web.RAILWAY_PUBLIC_DOMAIN}}` |
| `api` | `RATE_LIMIT_TRUST_FORWARDED_FOR` | `true` (the Railway edge is the only path to the API) |
| `web` | `PORT` | `3000` |
| `web` | `PUBLIC_API_BASE_URL` | `https://${{api.RAILWAY_PUBLIC_DOMAIN}}` (build argument, baked into the bundle) |

No value is secret. Changing a domain requires a `web` rebuild, because the API URL is compiled
into the static bundle.

## Local environment

Copy `.env.example` to `.env` when it exists. `.env` is git-ignored. Do not add real values to
`.env.example` — placeholders only.

## GitHub repository secrets

| Environment | Secret | Value |
|-------------|--------|-------|
| `railway-staging` | `RAILWAY_TOKEN` | Railway **project token** for project `receipt-risk-detector`, environment `staging` |

The deploy workflow (`.github/workflows/deploy-railway.yml`) is the only consumer. The secret lives in
the GitHub Environment `railway-staging`, whose deployment branch policy admits only `main`, so
workflows on other branches cannot read it. The environment has no required reviewers on purpose:
a merge to `main` is the approval, and the demo deploys without a second click.

To rotate the token: create a new project token in Railway (project settings, Tokens, environment
`staging`), run `gh secret set RAILWAY_TOKEN --env railway-staging --repo montesgp/receipt-risk-detector`
and paste it, then delete the old token in Railway.

## One-time maintainer bootstrap

These steps are manual and are not automated by CI:

1. **Labels** — `.github/labels.sh montesgp/receipt-risk-detector` (needs `gh` with admin scope
   and `jq`). Re-runnable; reconciles drift from `.github/labels.json`.
2. **Branch protection** — apply the `dev` and `main` payloads from the change design.
3. **Railway** — create the project with one `staging` environment, create the `api` and `web`
   services empty, apply the [service settings](#railway-service-settings), generate both
   domains. Do not connect a GitHub source: deploys come from GitHub Actions (ADR 0006). Create a
   project token for environment `staging` and store it as `RAILWAY_TOKEN` in the GitHub
   Environment `railway-staging` (branch policy: `main` only), then run the
   `Deploy demo (Railway)` workflow on `main` for the first build.
4. **Wiki** — clone `receipt-risk-detector.wiki.git` and push the pages from `docs/wiki/`.

## Leak response

If a secret is exposed: rotate it first, then rewrite history or delete the artifact, then record
what was rotated. Report privately per
[SECURITY.md](https://github.com/montesgp/receipt-risk-detector/blob/main/SECURITY.md) — never in
a public issue.
