# Proposal: add-connector-tickerlayer

## Why

The catalog has no provider for currency pairs or commodities, and nothing
that reads quotes and bars for several asset classes in one format.
TickerLayer (tickerlayer.com) sells that data per call: forex, commodities,
stock indices, stocks, ETFs, crypto and government bond yields, with market
hours and holidays.

## What Changes

- **connectors/tickerlayer**: 26 synchronous GETs against
  `https://x402.tickerlayer.com`, 30 s request / 45 s run.
  - `symbols` for forex, commodities, indices and crypto.
  - `quote`, `snapshot` and historical bars (`agg`) for those four and for
    stocks and ETFs.
  - `bond/last`, `markets/status`, `markets/sessions`, `markets/holidays`.
- **Identities are the vendor's paths**; no def pins `endpoint:`.
- **Payment is x402, not a key.** x402 v2, scheme `exact`, USDC on Base. The
  credential shape is empty and `auth.inject` adds nothing (the shape #85,
  #335 and #449 use). Through `directTransport` a call returns its 402 as
  data, at zero usage, and `output.fromError` names it `payment_required`.
  How the hosted transport pays is the open part of this change.
- **One pool, US dollars, two price rules.** Flat `PER_CALL` (0.01 or 0.02),
  and for bars a step function of the requested `limit`: 0.03 up to 100 bars,
  0.05 up to 500, 0.10 up to 1000. The steps are a `COMPOSITE` of a base fee
  and two 0-or-1 surcharge lines, so the estimate, the bill and the 402
  amount are the same number.
- **Three category leaves**: `forex` and `macro`, which monid.ai already
  shows under Finance, and `commodities`, which is new.

## Capabilities

- `tickerlayer-connector`.

## Non-goals

- Stock and ETF symbol lists: 1.2 MB and 350 KB in one answer, with no filter
  or paging on the gateway. A caller names the ticker instead.
- Last trade and previous bar: the snapshot and the bars already answer them.
- Bulk market status: priced in tenths of a cent per extra item.
- Streaming. The gateway is REST only.

## Impact

New connector tree and three category leaves. No schema or engine change, no
new `Unit`, preset or hook, `ENGINE_VERSION` unchanged.
