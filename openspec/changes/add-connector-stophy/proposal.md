# Proposal: add-connector-stophy

## Why

[Stophy](https://stophy.dev) is a web API for agents: web search, page
reading, and data from single sites. Every call here costs $0.001, and
errors and empty lists are free (https://docs.stophy.dev/pricing).
Submitted by the vendor.

## What Changes

- **connectors/stophy**: provider (`presets.auth.bearer()` on
  `https://api.stophy.dev`) and 11 endpoints: `search`, `scrape`,
  `youtube/search`, `youtube/transcript`, `reddit/search`, `reddit/post`,
  `google-maps/search`, `google-maps/reviews`, `amazon/search`,
  `amazon/product`, `tiktok/transcript`.
- **Billing**: one `default` pool in US dollars. List endpoints are leaf
  `PER_UNIT`, counted 1 when the list is not empty; the others are
  `PER_CALL`. `consolidate` lifts the vendor's `cost_usd` receipt out of
  the answer, and it settles the run (D27).
- **Site tools**: nine endpoints share `POST /v1/scrape`. Each declares its
  own `endpoint:`, and `input.toRequest` adds the tool's name, so the
  caller sends only the tool's options.
- **ids.lock.json**: the 11 new ids.

## Capabilities

- `stophy-connector`.

## Non-goals

- Stophy's other 99 site tools, and crawl, parse, browsers and monitors.
- The premium proxy, the AI formats and more than 10 search results: each
  changes the price of a call.

## Impact

New connector tree only. No engine, schema or compiler change.
