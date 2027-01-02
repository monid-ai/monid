# Proposal: add-connector-crawlora

## Why

[Crawlora](https://crawlora.net) returns public web data as JSON. This adds
twelve endpoints over sources the catalog does not cover today (SofaScore,
TradingView, Rotten Tomatoes, JustWatch, Vivid Seats, Flightradar24, TCGplayer
and StockX), plus company enrichment. Submitted by the vendor.

## What Changes

- **connectors/crawlora**: provider (`presets.auth.header("x-api-key")` on
  `https://api.crawlora.net/api/v1`) and 12 synchronous GET endpoints. Each is a
  flat `PER_CALL` in Crawlora credits: 1, 2, 3 or 10 by endpoint. Provider-level
  `output.fromError` keeps the vendor's reason for 400 and 404 and answers a
  neutral `provider_unavailable` for everything else.
- **connectors/categories.ts**: three new leaves, `sports`, `entertainment` and
  `collectibles`.
- **Fixtures**: one recorded success per endpoint, plus shared recorded chains for
  a 400, a 401, a 404 and an empty search.
- No `design.md`: no schema or engine change.

## Capabilities

- `crawlora-connector`.

## Non-goals

- Crawlora's other endpoints, including the platforms Monid already covers.
- Settling from the `X-Credit-Cost` response header: usage hooks read the body
  only, and the price of each endpoint is fixed.

## Impact

- Additive. No existing endpoint, schema or engine code changes.
