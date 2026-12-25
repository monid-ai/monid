# Proposal: add-connector-searchapi

## Why

[SearchApi](https://www.searchapi.io) returns live search engine results as
JSON: Google (Search with the AI Overview, AI Mode, News, Maps, Shopping,
Scholar, Trends and more), Bing, YouTube, Amazon, Instagram and over 200
engines in all. Every engine is one `GET /api/v1/search` chosen by the
`engine` query parameter, priced at 1 search per request
(https://www.searchapi.io/pricing). Submitted by the vendor. It adds
Google verticals the catalog lacks (Maps reviews, Scholar, Trends, Ads
Transparency, YouTube transcripts) behind one key.

## What Changes

- **connectors/searchapi**: provider (`presets.auth.bearer()` on
  `https://www.searchapi.io/api/v1`, one `default` pool "SearchApi
  searches", provider-level leaf `PER_CALL` at 1 search, `output.fromError`
  reading the vendor's `{error}` body) and 16 endpoints:
  `google/search`, `google/ai-mode`, `google/news`, `google/maps`,
  `google/maps/reviews`, `google/local`, `google/shopping`,
  `google/scholar`, `google/trends`, `google/ads-transparency`,
  `bing/search`, `youtube/search`, `youtube/video`, `youtube/transcript`,
  `amazon/search`, `instagram/profile`.
- Every endpoint shares the native path `/search`, so each declares its
  public `endpoint`. Its `input.toRequest` adds the `engine` value, so a
  caller never sends it; the query schemas are `.strict()`, so a caller
  cannot override it either.
- Fixtures are provider-level chains in `connectors/searchapi/fixtures/`
  with `{{request.url}}` bindings: one recorded happy path per endpoint,
  a recorded no-results 200, and one recorded 401 that every endpoint's
  provider-error test replays against its own request.

## Billing

1 search per successful call. A non-2xx draws nothing (the engine
zero-bills it). A 200 whose engine found nothing carries an `error` string
in place of the results; SearchApi bills that search, so the connector
does too. No vendor meter on the envelope, so there is no `consolidate`.

## Capabilities

- `searchapi-connector`.

## Non-goals

- The other SearchApi engines (Google Flights, Hotels, Jobs, Images,
  Patents, Walmart, eBay, TikTok and more). Same shape; they can follow in
  a later change.
- `api_key` in the query string (the vendor accepts it; the header keeps
  the key out of URLs).

## Impact

New connector tree and 16 new ids in `connectors/ids.lock.json`; no
schema, engine or compiler change, so the version stays.
