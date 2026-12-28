# Proposal: add-connector-tapline

## Why

[Tapline](https://tapline.sh) serves public web data as JSON over
synchronous HTTP calls, priced in its own credits. Submitted by the vendor.

The change is 25 endpoints, picked two ways:

- **High demand**: the Facebook, Instagram, TikTok, X, LinkedIn and YouTube
  calls that agents run most. A second source keeps them up when one
  provider fails.
- **New to this repo**: Pinterest search, Indeed job search, Zillow property
  details, Facebook Marketplace search and Shopify store products. No
  connector here covers them.

## What Changes

- **connectors/tapline**: one provider (`presets.auth.header("X-API-Key")`
  on `https://api.tapline.sh`, `User-Agent: tapline-monid-connector`, one
  `default` credit pool, provider-level `output.fromError`) and 25
  synchronous JSON endpoints from Tapline's OpenAPI (verified 2026-12-28).
- **connectors/categories.ts**: new leaves `pinterest`, `real-estate`,
  `shopify`.
- **connectors/ids.lock.json**: the 25 tapline ids, nothing else.

## Capabilities

- `tapline-connector`.

## Non-goals

- Tapline's other endpoints and platforms: a later change, if wanted.
- `/v1/account/credits`: account plumbing, not agent data.

## Impact

New connector tree and three category leaves; no schema, engine or compiler
change. Version stays.
