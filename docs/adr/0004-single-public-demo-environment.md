# ADR 0004: One public demo environment that deploys from `main`

## Status

Accepted. Amends the environment topology of
[ADR 0001](0001-railway-as-deployment-target.md); Railway stays the deployment target.
The always-on cost described below is removed by
[ADR 0005](0005-serverless-sleep-for-the-public-demo.md), and the deploy mechanism is defined by
[ADR 0006](0006-deploy-the-demo-from-github-actions.md).

## Context

ADR 0001 planned two Railway environments: `dev` → staging and `main` → production. The project
is not a production service. Its live deployment exists so that people can try it from a public
link, and one always-on copy of the API (OCR and vision models stay loaded in memory) is the
largest running cost. The first deployment (Railway project `innovative-vision`, September 2026)
lived in a different Railway account and is no longer the reference.

The demo is hosted in a Railway workspace that is shared with unrelated projects for now and is
expected to move to its own workspace later.

## Decision

- One Railway project, `receipt-risk-detector`, with a single environment named `staging`.
- Two services, `api` and `web`, both built from this repository's Dockerfiles and deploying
  automatically from `main`. `dev` is not deployed.
- The project is self-contained: no variable, volume, domain or network reference points to
  another project. Cross-service URLs use Railway references
  (`${{api.RAILWAY_PUBLIC_DOMAIN}}`, `${{web.RAILWAY_PUBLIC_DOMAIN}}`) instead of literal hosts.
- The published link is <https://montesgp.github.io/receipt-risk-detector/>, never a Railway
  domain. It is a GitHub Pages redirect served from the `gh-pages` branch, whose `index.html` holds
  the only copy of the demo URL, so links already shared on social media survive a move.
- Service settings are recorded in [Environment and Secrets](../wiki/Environment-and-Secrets.md)
  because Railway no longer applies `railway.json` to services created after its Config as Code
  cutoff (2026-12-01).

## Consequences

- Moving the demo to another workspace is a whole-project transfer; nothing outside the project
  has to be rewired. Rebuilding it from scratch follows the documented service settings. If the
  Railway domain changes, only the `gh-pages` redirect is updated.
- `main` is what the public sees. Changes are verified locally (Docker Compose and the test
  suites) before `dev` is promoted to `main`; there is no hosted pre-release environment.
- A `production` environment can be added later from `staging` without changing application code.
- The environment name `staging` signals that the demo carries no availability or data guarantees.

## References

- [ADR 0001](0001-railway-as-deployment-target.md)
- [ADR 0003](0003-rate-limit-token-bucket.md) (`RATE_LIMIT_TRUST_FORWARDED_FOR` behind the Railway edge)
- `CONTRIBUTING.md` (Branching policy)
