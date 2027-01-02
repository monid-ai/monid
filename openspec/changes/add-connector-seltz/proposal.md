# Proposal: add-connector-seltz

## Why

[Seltz](https://seltz.ai) is a web search and page fetch API for AI agents,
served from its own index. One search endpoint covers the general web, news,
Wikipedia, people, companies and company financial filings. Submitted by the
vendor.

## What Changes

- **connectors/seltz**: provider (`presets.auth.header("x-api-key")` on
  `https://api.seltz.ai`) and two synchronous endpoints, `v1/search` and
  `v1/fetch`.
- **Usage**: US dollars, pinned from https://docs.seltz.ai/pricing (read
  2026-12-24). Search is $0.003 (tier `pro`, the default) or $0.001 (tier
  `base`) per search. Fetch is $0.001 per URL returned with status `ok`.
- **Fixtures**: synthetic, shaped from the published OpenAPI.

## Capabilities

- `seltz-connector`.

## Non-goals

- `/v1/answer`, `/v1/agent/runs` and `/v1/monitors`.

## Impact

New connector tree only. No schema, engine or compiler changes.
