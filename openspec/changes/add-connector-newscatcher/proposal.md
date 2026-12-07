# Proposal: add-connector-newscatcher

## Why

NewsCatcher (newscatcherapi.com) is a news API built for agents. The
catalog's news endpoints today are keyword and curated feeds (opoint,
apify, blockrun); NewsCatcher adds three jobs they do not cover:

- **ranked news search in every language** over the last 30 days, with
  articles grouped into stories and each story's newsroom count;
- **exhaustive boolean retrieval** over the last 12 months with an exact
  `total_hits`, which is what counts, trend lines and share of voice
  need;
- **every article of one story**, to see how widely something was
  reported and who broke it.

This change is submitted by NewsCatcher, the vendor. Mechanically it is an
easy fit: one host, one `x-api-key` header, three synchronous GETs, and no
usage meter in any response. Nothing here needs a new engine capability,
so the change carries no `design.md` (the AGENT.md rule for a connector
that moves no contract).

## What Changes

- **connectors/newscatcher**: 3 synchronous GET endpoints against
  `https://api.newscatcherapi.com`, `presets.auth.header("x-api-key")`,
  60 s request / 75 s run (a high-effort search runs an LLM rerank and is
  the slowest call, a few seconds), one pool of NewsCatcher credits.
  - `GET /news-api/search`
  - `GET /news-api/articles`
  - `GET /news-api/stories/{story_id}`
- **Identities are the vendor's paths with the product prefix**
  (`newscatcher#news-api/search`). The same host serves NewsCatcher's
  research agent under `/agent/...`, so keeping the prefix lets a later
  change add those endpoints without renaming an id here.
- **One pool, three draws.** The vendor meters one pool of NewsCatcher
  credits (NCC) shared by every product
  (https://www.newscatcherapi.com/docs/get-started/credits-and-pricing,
  read 2026-12-04). Only a 2xx is charged; a success with no results is
  still charged. Public top-ups are $25 for 25,000 NCC; the dollar
  conversion is the broker card's, not the doc's.
  - `search` is `PER_UNIT·CREDIT`, one credit per unit, counting 1, 5 or
    10 for `effort` low, medium or high (the orbit form: the count IS the
    draw). The estimate and the evidence both read the requested effort:
    the vendor's pricing page says "A search is charged by the effort you
    ask for", so the `effort` the response reports is not billed.
  - `articles` is `PER_CALL`, 5 credits per page whatever its size.
  - `stories/{story_id}` is `PER_CALL`, 1 credit.
  - No response carries a meter, so there is no `consolidate`; the tests
    hold the three draws as literals.
- **`effort` is defaulted at the binding, nothing else is.** `effort`
  selects the price, so the binding applies the vendor's documented
  default (`medium`, D25) and the estimate can read it; every other
  vendor default is stated in its describe and left to the server.
- **Strict mirrors** of the live OpenAPI (News API v1.3.14, read
  2026-12-04): same names, enums and bounds, every object `.strict()`, so
  a misspelled field is INVALID_INPUT before a paid call. The story id is
  a UUID-shaped `pattern`, so a path like `../subscription` never reaches
  the wire.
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
  `provider.test.ts`, strict mirrors, provider-level fixture chains.
- orbit: `PER_UNIT·CREDIT` where the count is the vendor's draw.
- exa: a price-selecting option defaulted at the binding.

## Non-goals

The News API and the Agent API publish 50+ operations on this host; 3 are
added here.

- **`POST /news-api/search` and `POST /news-api/articles`**: the same
  operations with a JSON body; the GET forms cover them.
- **`GET /news-api/subscription`** reports on the operating account (plan,
  balance), a reconciliation tool for the host rather than a caller
  endpoint. It is free and serves the live per-call rates.
- **`include` on search** (entities, sentiment, themes, embedding): for
  Enterprise accounts only, 403 otherwise. Left out of the mirror, so the
  strict object refuses it.
- **The Agent API** (`/agent/...`: event and company research runs,
  monitors, company lists): asynchronous runs priced from 500 to 6,000+
  credits, with per-key state (lists, monitors) on the shared account. A
  candidate for a later change using the async run protocol; the research
  run itself is the natural first endpoint.

## Impact

- New: `connectors/newscatcher/**` (provider, one shared schema file, 3
  endpoints with their mirrors and tests, provider-level fixture chains,
  a provider suite), three ids in `connectors/ids.lock.json`, this change.
- `connectors/categories.ts` is untouched (`news-search` exists).
- No schema, compiler, or engine change; `ENGINE_VERSION` untouched.
