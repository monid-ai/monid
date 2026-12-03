# Proposal: add-connector-bricktrack

## Why

BrickTrack (https://www.bricktrack.dev) — Find LEGO sets and read a set's price history. 2 synchronous GET endpoints, one API key, no new engine capability.

## What Changes

- **connectors/bricktrack** — 2 endpoints, auth a `Bearer` token, 60 s timeouts:
  - `bricktrack#search` (`GET /search`, `lego`): Find LEGO sets by name, theme or set number. Free.
  - `bricktrack#history` (`GET /history`, `lego`): Read the price history BrickTrack has recorded. Free.
- **Billing**: The two reads here are free on BrickTrack: the vendor OpenAPI marks searching and the price history free (up to 30 searches and 600 history reads an hour; on the free plan each call counts toward 200 requests a month); both answered live on 2026-12-01. BrickTrack's credits pay for tracking and price checks, which this connector does not expose, so it declares no credit pool and every endpoint is FREE.
- Fixtures: `synthetic-` happy and 401 chains, bodies from the vendor OpenAPI examples. Replace via `deno task record` when `BRICKTRACK_API_KEY` exists.

## Capabilities

- `bricktrack-connector`.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new hook; one new category leaf, `lego` (LEGO data: sets, prices, and availability), in `connectors/categories.ts`.
