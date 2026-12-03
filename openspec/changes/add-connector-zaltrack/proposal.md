# Proposal: add-connector-zaltrack

## Why

ZalTrack (https://www.zaltrack.dev) — Search Zalando stores and read a product's price history. 2 synchronous GET endpoints, one API key, no new engine capability.

## What Changes

- **connectors/zaltrack** — 2 endpoints, auth a `Bearer` token, 60 s timeouts:
  - `zaltrack#search` (`GET /search`, `zalando`): Search Zalando for products. Free.
  - `zaltrack#history` (`GET /history`, `zalando`): Read the price history ZalTrack has recorded. Free.
- **Billing**: The two reads here are free on ZalTrack: the vendor OpenAPI marks searching and the price history free (up to 30 searches and 600 history reads an hour; on the free plan each call counts toward 200 requests a month); both answered live on 2026-12-01. ZalTrack's credits pay for tracking and price checks, which this connector does not expose, so it declares no credit pool and every endpoint is FREE.
- Fixtures: `synthetic-` happy and 401 chains, bodies from the vendor OpenAPI examples. Replace via `deno task record` when `ZALTRACK_API_KEY` exists.

## Capabilities

- `zaltrack-connector`.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new hook; one new category leaf, `zalando` (Zalando data: fashion products, prices, and availability), in `connectors/categories.ts`.
