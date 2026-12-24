# Proposal: add-connector-serpapi

## Why

SerpApi exposes 100+ search engines (Google, Search Index, Maps, Shopping,
News, Scholar, Flights, Hotels, Jobs, Images, YouTube, Amazon, Bing, and
more) behind a single uniform `GET https://serpapi.com/search` endpoint
with identical authentication (`api_key` query parameter) and identical
flat billing (1 search per successful call). Adding one generic
`serpapi#search` endpoint unlocks the entire SerpApi catalog immediately
and stays automatically up to date as SerpApi adds engines and parameters,
without maintaining dozens of per-engine endpoint definitions.

## What Changes

- **connectors/serpapi**: provider (`https://serpapi.com`, inline
  `auth.inject` appending `api_key` query parameter, 30 s timeouts, one
  credit pool `default` labelled "SerpApi searches") and 1 endpoint:
  - `serpapi#search` (`GET /search`, `web-search`): accepts required
    `engine`, optional `q`, `output` (`"json"` | `"md"`), `no_cache`, and
    arbitrary engine-specific query parameters (scalars or scalar arrays
    via `.catchall(...)`). `input.toRequest` strips any caller-supplied
    `api_key` and defaults `source` to `"monid"`.
- **Billing**: flat `PER_CALL` of 1 search per successful 2xx call across
  all engines (empty results bill 1; non-2xx errors bill 0). No
  `usage.consolidate`: responses carry no usage receipt.
- **Provider-level fixtures**: `synthetic-google-ok`,
  `synthetic-search-index-md`, `synthetic-search-empty`,
  `synthetic-bad-request` (400), and `synthetic-unauthorized` (401), built
  from real `serpapi.com/search` responses with `{{request.url}}`
  bindings and `api_key=test-key`.
- **connectors/ids.lock.json**: `serpapi#search`.
- **openspec/changes/add-connector-serpapi**: this proposal, spec, and
  tasks. No `design.md`: no schema, engine, or compiler change.

## Capabilities

- `serpapi-connector`.

## Non-goals

- Per-engine typed endpoint wrappers: every SerpApi engine shares the
  same wire path, auth, and billing; specialized wrappers can be added
  later only if a specific engine ever needs stricter input gating.
- Async archive polling (`async=true` + `/searches/{id}.json`) and
  `/locations.json` helper endpoint.

## Impact

New connector tree. No schema, engine, or compiler change:
`ENGINE_VERSION` unchanged, no new preset, no new hook, no new category
leaf.
