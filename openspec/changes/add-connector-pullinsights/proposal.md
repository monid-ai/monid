# Proposal: add-connector-pullinsights

## Why

Agents doing account research need org charts, company profiles and person
profiles. Pull Insights (https://pullinsights.dev) serves all three over a
REST API and charges nothing when it finds nothing.

## What Changes

- **connectors/pullinsights**: 3 endpoints against
  `https://account.pullinsights.dev`, bearer auth: `company/org-chart`,
  `company/overview`, `person/profile`.
- All three submit to one vendor route (`POST /v1/jobs`) and poll
  `GET /v1/jobs/{id}`, so the lifecycle is authored once on the provider.
  Each endpoint declares `endpoint:` and uses `input.toRequest` to set the job
  type and price ceiling.
- The submit idempotency key derives from `data.run.runId`.
- Flat `PER_CALL` pricing in US dollars.
- Synthetic fixtures only: the payloads describe real people.

## Capabilities

- `pullinsights-connector`.

## Non-goals

- Department listings, contact reveal and pagination are not exposed.
- No engine or schema change, and no new category leaf.

## Impact

New connector tree and three ids in the lock file.
