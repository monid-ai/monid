# Proposal: add-connector-serpapi

## Why

SerpApi exposes 100+ search engines (Google, Search Index, Maps, Shopping,
News, Scholar, Flights, Hotels, Jobs, Images, YouTube, Amazon, Bing, and
more) behind one uniform `GET https://serpapi.com/search` endpoint with
the same authentication (`api_key` query parameter) and flat billing (1
search per successful call). One generic `serpapi#search` endpoint brings
the full SerpApi catalog into the open connector repository without
maintaining per-engine endpoint definitions.

## What Changes

- **connectors/serpapi**: provider (`https://serpapi.com`, inline
  `auth.inject` appending `api_key` query parameter, 30 s timeouts, one
  credit pool `default` labelled "SerpApi searches") and 1 endpoint:
  - `serpapi#search` (`GET /search`): accepts required `engine`
    (`/^[a-z0-9][a-z0-9_-]*$/i`), optional `q`, `output` (`"json"` |
    `"md"`), `no_cache`, and arbitrary engine-specific scalar or
    scalar-array query parameters via `.catchall(...)`. `input.toRequest`
    strips any caller-supplied `api_key` (case-insensitive) and blank
    keys, and defaults `source` to `"monid"`.
- **Billing**: flat `PER_CALL` of 1 search per 2xx call (empty results
  bill 1; non-2xx errors bill 0). No `usage.consolidate`.
- **Provider-level fixtures**: `synthetic-google-ok`,
  `synthetic-search-index-md`, `synthetic-search-empty`,
  `synthetic-bad-request` (400), and `synthetic-unauthorized` (401).
- **connectors/ids.lock.json**: `serpapi#search`.
- **openspec/changes/add-connector-serpapi**: this proposal, spec, and
  tasks. No `design.md`: no schema, engine, or compiler change.

## Capabilities

- `serpapi-connector`.

## Non-goals

- Per-engine typed endpoint wrappers.
- Async archive polling (`async=true` + `/searches/{id}.json`) and
  `/locations.json`.

## Impact

New connector tree only. No schema, engine, or compiler change
(`ENGINE_VERSION` unchanged).
