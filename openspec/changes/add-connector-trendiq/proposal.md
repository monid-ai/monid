# Proposal: add-connector-trendiq

## Why

Trend IQ (trendiq.net) is an AI chart-analysis app: it reads a market's
candles and returns a trade plan (signal, entry, stop-loss, take-profit,
reward-to-risk and the reasons). Adding it gives Monid agents a single call
that turns "what is the setup on BTC 4h?" into concrete price levels, for
crypto perps and the US stocks, commodities, FX and indices that Hyperliquid
lists, with no new engine capability.

## What Changes

- Add the `trendiq` provider with Bearer authentication against
  `https://trendiq.net` and one US-dollar credit pool.
- Add `/v1/analyze`, a synchronous POST to `/api/v1/partner/analyze` that
  returns one trade plan for a Hyperliquid market and timeframe, billed a flat
  $0.50 per plan (HTTP 200). Every non-2xx is zero-billed.

## Capabilities

- `trendiq-connector`.

## Non-goals

- Trend IQ's per-user API (`/api/v1/analyze` with user keys and credits).
- Markets Hyperliquid does not list (A-shares, Hong Kong stocks, spot FX
  outside the xyz dex) and caller-supplied candles.

## Impact

New connector tree only, plus its id in `connectors/ids.lock.json`. No schema
or engine changes.
