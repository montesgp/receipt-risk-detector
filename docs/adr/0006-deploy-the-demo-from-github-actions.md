# ADR 0006: Deploy the public demo from GitHub Actions with a Railway project token

## Status

Accepted (2026-12-26). Defines how `main` reaches the demo described in
[ADR 0004](0004-single-public-demo-environment.md).

## Context

ADR 0004 expects `main` to deploy automatically. Railway's GitHub integration cannot do that here.
The demo lives in a Railway workspace that is shared with unrelated projects and is expected to move.
Railway creates a deploy trigger only when a member of that workspace has a linked GitHub identity
with access to the repository, and none does. Installing the Railway GitHub App on the repository
owner's account is not enough. The owner does not want to link the personal GitHub account to that
workspace, because the link would lose its purpose when the demo moves. Without a trigger, every
merge to `main` needed a manual deploy.

## Decision

- **Deploy from GitHub Actions.**
  - On a push to `main`, the `CI` workflow runs two extra jobs after `api`, `web` and `web-e2e` pass:
    `deploy-plan` selects the services whose files changed (`apps/api/**`, `apps/web/**`) since the
    last `main` commit whose CI run succeeded, so a failed or superseded run loses nothing, and
    `deploy` calls `.github/workflows/deploy-railway.yml`.
  - That workflow runs `railway up --service <name> --environment staging --ci` for each selected
    service, then waits until Railway reports the deployment healthy or failed. It can also be run by hand, always against `main`.
- **Use a project token.** Railway authenticates the workflow with a project token scoped to project
  `receipt-risk-detector` and environment `staging`. It cannot reach other projects or environments,
  and it does not depend on who belongs to the workspace or on any linked GitHub account.
- **Keep the token in a GitHub Environment.** The token is the `RAILWAY_TOKEN` secret of the GitHub
  Environment `railway-staging`. Its deployment branch policy admits only `main`. It has no required
  reviewers, because merging to `main` is the approval.
- **Do not cancel runs on `main`.** CI no longer cancels an in-progress run on `main`, so a deploy is
  never cut off halfway.

## Consequences

- A merge to `main` deploys again without manual steps, and only for the services that changed.
- **The demo can move without rework.** Moving it to another Railway workspace or account needs a new
  project token in the `RAILWAY_TOKEN` secret, nothing else. GitHub-side settings do not change.
- **Built from the checkout.** Railway builds from the uploaded checkout, not from a Railway-side clone,
  so the build context is exactly the tested commit.
- **The token is a credential.** Rotate it in Railway and update the secret; see
  `docs/wiki/Environment-and-Secrets.md`.
- **Native integration stays possible.** If the demo moves to a workspace whose members can see the
  repository, it can use Railway's native integration again. The deploy jobs would then be removed,
  to avoid double deploys.
