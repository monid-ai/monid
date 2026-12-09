# Proposal: add-connector-newscatcher

## Why

NewsCatcher (newscatcherapi.com) is a news API built for agents. The
catalog's news endpoints today are keyword and curated feeds (opoint,
apify, blockrun). NewsCatcher adds **ranked news search in every
language** over the last 30 days: articles ranked by relevance, publisher
authority, coverage and freshness, grouped into stories with each story's
newsroom count.

This change is submitted by NewsCatcher, the vendor. The operating key is
shared by every Monid user, so NewsCatcher lists one endpoint, search.
Mechanically it is an easy fit: one host, one `x-api-key` header, one
synchronous GET, and no usage meter in the response. Nothing here needs a
new engine capability, so the change carries no `design.md` (the AGENT.md
rule for a connector that moves no contract).

## What Changes

- **connectors/newscatcher**: 1 synchronous GET endpoint,
  `GET /news-api/search`, against `https://api.newscatcherapi.com`,
  `presets.auth.header("x-api-key")`, 60 s request / 75 s run (a
  high-effort search runs an LLM rerank, a few seconds), one pool of
  NewsCatcher credits.
- **The identity is the vendor's path with the product prefix**
  (`newscatcher#news-api/search`). The same host serves NewsCatcher's
  other APIs, so keeping the prefix lets a later change add endpoints
  without renaming this id.
- **One pool, one draw by effort.** The vendor meters one pool of
  NewsCatcher credits (NCC)
  (https://www.newscatcherapi.com/docs/get-started/credits-and-pricing,
  read 2026-12-04). Only a 2xx is charged; a success with no results is
  still charged. Public top-ups are $25 for 25,000 NCC; the dollar
  conversion is the broker card's, not the doc's.
  - `search` is `PER_UNIT·CREDIT`, one credit per unit, counting 1, 5 or
    10 for `effort` low, medium or high (the orbit form: the count IS the
    draw). The estimate and the evidence both read the requested effort:
    the vendor's pricing page says "A search is charged by the effort you
    ask for", so the `effort` the response reports is not billed.
  - No response carries a meter, so there is no `consolidate`; the tests
    hold the draw as a literal.
- **`effort` is defaulted at the binding, nothing else is.** `effort`
  selects the price, so the binding applies the vendor's documented
  default (`medium`, D25) and the estimate can read it; every other
  vendor default is stated in its describe and left to the server.
- **A strict mirror** of the live OpenAPI (News API v1.3.14, read
  2026-12-04): same names, enums and bounds, `.strict()`, so a misspelled
  field is INVALID_INPUT before a paid call.
- **List filters are arrays, joined to one comma-separated value.** The
  vendor takes each list "comma-separated or as an array", but refuses a
  repeated key with HTTP 422 (measured live 2026-12-07), and repeated keys
  are the engine's only array spelling. The provider declares one generic
  `input.toRequest` that joins every array leaf with commas (litescrape's
  hook, verbatim), so agents still pass arrays.
- **Output passes through untouched.** No field describes the operating
  account, so there is no `output.fromResponse`.

## Capabilities

- `newscatcher-connector`.

## Precedents

- channel3: one credit pool, no vendor meter, literal rate table in
  `provider.test.ts`, strict mirrors.
- orbit: `PER_UNIT·CREDIT` where the count is the vendor's draw.
- exa: a price-selecting option defaulted at the binding.
- litescrape: the array-to-CSV `input.toRequest`.

## Non-goals

- **The other News API reads** (`GET /news-api/articles`,
  `GET /news-api/stories/{story_id}`): NewsCatcher lists search only on
  the shared key for now. The filter fragments sit in
  `schema/common.ts` so articles can reuse them later.
- **`POST /news-api/search`**: the same operation with a JSON body; the
  GET form covers it.
- **`GET /news-api/subscription`** reports on the operating account (plan,
  balance), a reconciliation tool for the host rather than a caller
  endpoint.
- **`include` on search** (entities, sentiment, themes, embedding): for
  Enterprise accounts only, 403 otherwise. Left out of the mirror, so the
  strict object refuses it.
- **The Agent API** (`/agent/...`): asynchronous research runs priced
  from 500 to 6,000+ credits. A candidate for a later change using the
  async run protocol.

## Impact

- New: `connectors/newscatcher/**` (provider, one schema fragment file,
  the search endpoint with its mirror, tests and fixtures, a provider
  suite), one id in `connectors/ids.lock.json`, this change.
- `connectors/categories.ts` is untouched (`news-search` exists).
- No schema, compiler, or engine change; `ENGINE_VERSION` untouched.
