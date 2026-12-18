# Proposal: add-connector-desearch

## Why

[Desearch](https://www.desearch.ai) is a real-time search API for agents:
keyword search over live X (Twitter) posts, single post lookup, Reddit
post search, web search results and page extraction, priced in US
dollars per result (https://api.desearch.ai/pricing.json, read
2026-12-08). Submitted by the vendor. It adds a provider whose X search
is first-party and priced per post returned, next to the web-search and
web-scraping categories.

## What Changes

- **connectors/desearch** — provider (`presets.auth.header("Authorization")`,
  the raw key with no `Bearer` prefix, on `https://api.desearch.ai`), one
  `default` credit pool in US dollars, and 5 synchronous endpoints:
  - `desearch#twitter` (`GET /twitter`): PER_UNIT $0.00015 per unique post
    returned, floored at the vendor's 10-post minimum (an empty page is
    charged that minimum); estimate reserves one page of 20.
  - `desearch#twitter/post` (`GET /twitter/post`): PER_CALL $0.00015.
  - `desearch#web` (`GET /web`): PER_UNIT $0.001, counted only when
    `data` is non-empty (the vendor does not charge an empty search).
  - `desearch#web/extract` (`GET /web/extract`): COMPOSITE of a $0.0005
    page fee and a $0.001 `js_render` surcharge when `js=true` (the
    vendor's $0.0015 JS rate).
  - `desearch#reddit/search` (`POST /desearch/reddit/search`, `endpoint`
    declared so the id drops the vendor's `/desearch` prefix): PER_CALL
    $0.00207, empty page included.
- **Vendor meter (D27)** — billed JSON object bodies carry `cost_usd`,
  `usage_count`, `service` and `currency`. The provider `consolidate`
  claims `cost_usd` and strips all four from the payload. Array and text
  bodies carry the same numbers only in `X-Desearch-*` headers, so those
  endpoints settle on the derived fold, which follows the vendor's own
  counting rules.
- **Errors** — provider-level `output.fromError` reads `{detail}` (string),
  a FastAPI validation list `{detail: [{msg}]}`, or `{error}` (402
  `insufficient_balance`).
- **Fixtures** — provider-level chains: 7 recorded with a vendor key on
  2026-12-08 (`deno task record`, trimmed and scrubbed; a 401 recorded with
  an invalid key) and 4 `synthetic-` chains for the empty and duplicate
  cases and `js=true`.
- **openspec/changes/add-connector-desearch** — this proposal; no
  `design.md` (no schema/engine contract change, no new Units).

## Capabilities

- `desearch-connector`.

## Non-goals

- **Paging.** `/twitter` and `/desearch/reddit/search` return the next-page
  cursor in the `x-desearch-next-cursor` response header, which a
  synchronous endpoint cannot hand back; `cursor` is not exposed and both
  endpoints return the first page. `/web` pages with `start` and is
  covered.
- `/twitter` `count` (deprecated by the vendor).
- The rest of the Desearch API (X user timelines and replies, TikTok,
  Instagram, Facebook, YouTube, Threads, People and Company Search,
  monitors): follow-up PRs once this one is reviewed.

## Impact

New connector tree and its `ids.lock.json` entries only; no
schema/engine/compiler changes — version stays.
