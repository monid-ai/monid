# Proposal: add-connector-serpwiz

## Why

[SerpWiz](https://serpwiz.com) returns live Google Search and Google Maps
results as JSON over two synchronous GETs, priced in its own queries (1
query per successful request; failed requests are free —
https://serpwiz.com/pricing, https://serpwiz.com/docs/errors). Submitted
by the vendor. It adds a Google SERP provider to `web-search` / `seo` and
a places provider to `maps`, with a surface simple enough to need no new
engine capability.

## What Changes

- **connectors/serpwiz** — provider (`presets.auth.header("X-API-Key")`
  on `https://api.serpwiz.com`, 60 s timeouts, one `default` pool
  labelled "US dollars") + 2 endpoints:
  - `v1/google/search` — one Google results page (10 organic results,
    plus ads, top stories, knowledge panel, related searches / People
    Also Ask). Query params `q`, `gl`, `hl`, `page`, `lr`, `cr`, `tbs`.
  - `v1/google/maps` — Google Maps places, up to 200 per request, by text
    (`q`, optionally scoped by `location`, `lat`/`lng`/`radius_km`,
    `bbox`, `polygon`) or by `place_id` / `url`; optional reviews,
    photos, popular times and place details on the same request. 120 s
    timeouts (extras are slower).
- **Identities are the vendor's paths** (`serpwiz#v1/google/search`,
  `serpwiz#v1/google/maps`), derived from `request.path`; no `endpoint:`.
- **Billing**: both endpoints are flat `PER_CALL`, $0.0001125 (the published $0.1125 per 1,000). Non-2xx is
  zero-billed by the engine, which matches the vendor (errors are free).
  No response carries a meter, so there is no `consolidate`; both
  quantities slots are the compiler-synthesized empty fn.
- **Strict mirrors**: both query objects are `.strict()`. The vendor's
  `query` alias for `q` is not mirrored (one spelling). Maps' "exactly
  one of `q`, `place_id`, `url`" is a cross-field rule and lives in
  `meta.notes` (the vendor answers a violation with a free 400).
- **Provider-level fixture chains** — recorded `search-ok`, `maps-ok`
  and a recorded 401 `provider-error` (serves both endpoints), trimmed,
  `{{request.url}}` bindings.
- **Errors** pass through raw: the vendor envelope
  (`{error: {status, code, message, request_id, docs}}`) is already
  digestible, so no `fromError`.

## Capabilities

- `serpwiz-connector`.

## Non-goals

- The vendor's Serper-compatible POST surface (`/serper/search`,
  `/serper/maps`, `/serper/places`) — same data, second spelling.
- Batch and account endpoints (account plumbing, not agent capability).

## Impact

New connector tree, two ids in `connectors/ids.lock.json`, this change.
No schema, compiler or engine change; `ENGINE_VERSION` untouched.
`connectors/categories.ts` untouched (`web-search`, `seo`, `maps` exist).
