# Proposal: add-connector-waltrack

## Why

Waltrack (https://www.waltrack.dev) — Search walmart.com and read a product's price history. 2 synchronous GET endpoints, one API key, no new engine capability.

## What Changes

- **connectors/waltrack** — 2 endpoints, auth a `Bearer` token, 60 s timeouts:
  - `waltrack#search` (`GET /search`, `walmart`): Search Walmart for products. Free.
  - `waltrack#history` (`GET /history`, `walmart`): Read the price history Waltrack has recorded. Free.
- **Billing**: The two reads here are free on Waltrack: the vendor OpenAPI marks searching and the price history free (up to 30 searches and 600 history reads an hour; on the free plan each call counts toward 200 requests a month); both answered live on 2026-12-01. Waltrack's credits pay for tracking and price checks, which this connector does not expose, so it declares no credit pool and every endpoint is FREE.
- Fixtures: `synthetic-` happy and 401 chains, bodies from the vendor OpenAPI examples. Replace via `deno task record` when `WALTRACK_API_KEY` exists.

## Capabilities

- `waltrack-connector`.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new hook; no new category leaf (`walmart` already exists).
