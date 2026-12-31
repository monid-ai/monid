# Proposal: add-connector-perplexity

## Why

The Perplexity Search API is a web search provider in the same class as
Exa, Keenable and Search1API: ranked results with page text extracted
into each result, one API key, one synchronous REST call. The catalog
reaches Perplexity today only through a reseller
(`dataforseo#ai/perplexity-*`), not through the vendor's own Search API.

## What Changes

- **connectors/perplexity**: provider (`presets.auth.bearer()` on
  `https://api.perplexity.ai`, 30 s timeouts) and 1 endpoint:
  - `perplexity#search` (`POST /search`, `web-search`): ranked results
    with title, URL and snippet (extracted page text). A result can also
    include publication and last-updated dates. Inputs: `query` (one
    string or an array of 1 to 5), `search_type` (`web` default, `fast`),
    `max_results` (1 to 20), `max_tokens_per_page` (1 to 1,000,000),
    `country`, `latitude` (-90 to 90), `longitude` (-180 to 180),
    `search_language_filter`, `search_domain_filter`,
    `search_recency_filter`, the four `MM/DD/YYYY` date filters and
    `display_server_time`. The body is strict, and an empty strict
    `queryParams` refuses a stray query parameter (the channel3
    `zNoQuery` precedent).
- **Billing**: one credit pool `default` ("US dollars"). COMPOSITE model
  with one PER_UNIT component per search type, counted under the
  request's `search_type`: `web` 0.005, `fast` 0.001 (vendor rate card,
  https://docs.perplexity.ai/docs/getting-started/pricing, read
  2026-12-03). One request is one unit, also for a `query` array. Monid
  charges zero for a successful search with no results. Perplexity still
  bills the broker (the search1api and keenable posture). No
  `usage.consolidate`: responses carry no usage receipt.
- **Provider-level fixture chains**: `search-ok`, `search-fast-ok`,
  `search-multi-ok`, `search-empty` and `provider-error` (a 401), all
  recorded with `deno task record`, with `{{request.url}}` bindings.
- **connectors/ids.lock.json**: `perplexity#search` only.
- **openspec/changes/add-connector-perplexity**: this proposal. No
  `design.md`: no schema, engine or compiler change, no new Unit.

## Capabilities

- `perplexity-connector`.

## Non-goals

- `search_type: "people"`: left out of this change. It bills at the
  standard Search API rate and allows up to 50 results, so it can follow
  in its own change.
- `snapshot_as_of`: every usage tier gets 50 Time Machine searches in
  total
  (https://docs.perplexity.ai/docs/admin/rate-limits-usage-tiers#time-machine-limits,
  read 2026-12-23), and one key serves every caller. It can follow when
  the key has a larger allowance.
- `max_tokens`: the Search API reference does not document it (read
  2026-12-21; `max_tokens_per_page` is documented and mirrored).
- Perplexity's other APIs (Agent, Embeddings, Context, Monitor), each its
  own change.

## Impact

New connector tree. No schema, engine or compiler change:
`ENGINE_VERSION` unchanged, no new preset, no new hook, no new category
leaf (`web-search` already exists).
