# Proposal: add-connector-pricebell

## Why

PriceBell (https://www.pricebell.dev) — Search Google Shopping in 33 countries and read a product's price history. 2 synchronous GET endpoints, one API key, no new engine capability.

## What Changes

- **connectors/pricebell** — 2 endpoints, auth a `Bearer` token, 60 s timeouts:
  - `pricebell#search` (`GET /search`, `google-shopping`): Search Google Shopping for products. Free.
  - `pricebell#history` (`GET /history`, `google-shopping`): Read the price history PriceBell has recorded. Free.
- **Billing**: The two reads here are free on PriceBell: the vendor OpenAPI says searching is free (up to 30 searches an hour) and that a price history uses no credit (up to 600 reads an hour); on the free plan each call counts toward 200 API requests a month. PriceBell's credits (1 credit = one price check of one product in one country, https://www.pricebell.dev/pricing) pay for tracking and price checks, which this connector does not expose, so it declares no credit pool and every endpoint is FREE.
- Fixtures: `synthetic-` happy and 401 chains, bodies from the vendor OpenAPI examples. Replace via `deno task record` when `PRICEBELL_API_KEY` exists.

## Capabilities

- `pricebell-connector`.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new hook; no new category leaf (`google-shopping` already exists).
