# Proposal: add-connector-watchlog

## Why

Watchlog (https://www.watchlog.dev) — Search the watch market and read a watch's price history. 2 synchronous GET endpoints, one API key, no new engine capability.

## What Changes

- **connectors/watchlog** — 2 endpoints, auth a `Bearer` token, 60 s timeouts:
  - `watchlog#search` (`GET /search`, `watches`): Search the watch market for products. Free.
  - `watchlog#history` (`GET /history`, `watches`): Read the price history Watchlog has recorded. Free.
- **Billing**: The two reads here are free on Watchlog: the vendor OpenAPI marks searching and the price history free (up to 30 searches and 600 history reads an hour; on the free plan each call counts toward 200 requests a month); both answered live on 2026-12-01. Watchlog's credits pay for tracking and price checks, which this connector does not expose, so it declares no credit pool and every endpoint is FREE.
- Fixtures: `synthetic-` happy and 401 chains, bodies from the vendor OpenAPI examples. Replace via `deno task record` when `WATCHLOG_API_KEY` exists.

## Capabilities

- `watchlog-connector`.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new hook; one new category leaf, `watches` (Watch market data: models, listings, and prices), in `connectors/categories.ts`.
