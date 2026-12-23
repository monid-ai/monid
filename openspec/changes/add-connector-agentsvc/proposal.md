# Proposal: add-connector-agentsvc

## Why

agentsvc.io sells pay-per-call web services to AI agents: 142 services,
each one `POST https://agentsvc.io/api/v1/proxy/<slug>` with a JSON body.
Seven of them overlap with categories already in the catalog (page reading,
web search, news search) or fill small gaps (email verification, domain
checks, sanctions screening, crypto news). Every service is synchronous and
flat-priced, so no engine capability is needed.

## What Changes

- **connectors/agentsvc**: 7 endpoints, bearer auth with an agentsvc
  prepaid credit token, 30 s timeouts, one credit pool `default` in US
  dollars.
  - `agentsvc#web-scrape` ($0.0015): one URL to Markdown.
  - `agentsvc#web-search` ($0.0055): ranked titles, URLs and snippets.
  - `agentsvc#news-search` ($0.005): English-language news by keyword.
  - `agentsvc#crypto-news` ($0.0025): five crypto outlets, merged and ranked.
  - `agentsvc#email-verify` ($0.005): SMTP mailbox probe.
  - `agentsvc#domain-check` ($0.009): RDAP, DNS and email security.
  - `agentsvc#sanctions-screen` ($0.005): OFAC SDN, EU and UN lists.
- Each endpoint pins its published flat price (`price_usdc` from
  `https://agentsvc.io/api/v1/services/<slug>`) as PER_CALL. The vendor
  states that failed calls are not charged; non-2xx responses settle at
  zero in the engine.
- A 2xx body's receipt (`payment.charged_usd`) settles the run through a
  provider-level `usage.consolidate`; the pinned prices serve estimates,
  the fallback and the cross-check.
- The provider unwraps the `{success, data}` envelope to `data`.
- Two new leaf categories: `email-verification` and `domain-data`.
  Sanctions screening uses `government-data`.
- Fixtures: all RECORDED with `deno task record`: one paid happy path per
  endpoint (`<endpoint>/fixtures/<slug>-ok.json`) and the 402 for a
  malformed token.

## Capabilities

- `agentsvc-connector`.

## Non-goals

- The other 135 services, the x402 payment path, watches and MCP.
- Reading balances (`GET /api/v1/credits`); `inspect` shows prices.

## Impact

New connector tree plus two category leaves. No schema or engine contract
change; `ENGINE_VERSION` unchanged.
