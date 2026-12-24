# Proposal: add-connector-namingfox

## Why

Agents get asked to name things: a startup, an app, a shop. A model can
write names, but it cannot know which domains are already registered, so
most of its ideas are taken. The catalog has no tool for this.

NamingFox is that tool behind one API: a description in, domain names
out, each one checked against the domain registry and scored from 1 to 10
with the reasons.

## What Changes

- **connectors/namingfox**: provider (`presets.auth.bearer()` on
  `https://api.namingfox.com/v1`) and 1 endpoint:
  - `namingfox#searches` (`POST /searches`, async): the submit answers
    202 with a search id, the lifecycle reads `GET /searches/{id}` until
    the search is `done` or `failed`, and one run returns the finished
    search. Searches take 1 to 9 minutes.
- **Billing**: one pool, `default` ("NamingFox credits"). A leaf
  `PER_UNIT` in `CREDIT` units, counted from NamingFox's own receipt
  (`credits.used` on the finished search), so a search that finds no
  names settles zero. The estimate is what NamingFox holds: names asked
  for × 1, 2, 3, 5 or 10 credits by score level
  (https://namingfox.com/pricing, checked 2026-12-24).
- **Retries**: the submit sends `Idempotency-Key: {runId}:submit`.
- **Category**: a new `domain-names` leaf in `connectors/categories.ts`.
- **Fixtures**: `search-done`, `provider-error` (401) and
  `too-many-names` (400) recorded 2026-12-24; three `synthetic-` chains
  for the filled, empty and failed search.

## Capabilities

- `namingfox-connector`.

## Non-goals

- `GET /searches/{id}` as a catalog endpoint: the lifecycle reads it
  inside the run.
- `GET /searches`, `GET /account` and `/invoices`: they show or spend the
  operator's account, which every caller of the key shares.

## Impact

New connector tree, one id in `connectors/ids.lock.json`, one category
leaf. No schema, engine or compiler change.
