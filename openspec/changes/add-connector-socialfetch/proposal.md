# Proposal: add-connector-socialfetch

## Why

[Social Fetch](https://www.socialfetch.dev) is a pay as you go API that
returns public social media data as structured JSON: profiles, posts,
comments, engagement metrics, transcripts and search, all in one
`{ data, meta }` envelope. It is one synchronous REST origin
(`https://api.socialfetch.dev`) with one `x-api-key` header, and it prices
every route in its own credits and reports each request's cost in
`meta.creditsCharged`. This change adds a starter set: a profile route and
a posts route for TikTok, Instagram, YouTube and X (Twitter).

## What Changes

- **connectors/socialfetch**: provider (`presets.auth.header("x-api-key")`
  on `https://api.socialfetch.dev`, one `default` credit pool labelled
  "Social Fetch credits", a provider `consolidate` that reads
  `meta.creditsCharged` and removes it from the output) and these
  endpoints, each on
  the vendor's own path (OpenAPI read 2026-12-08):

  | Endpoint id | Vendor route | Model |
  | --- | --- | --- |
  | `socialfetch#v1/tiktok/profiles/{handle}` | `GET /v1/tiktok/profiles/{handle}` | PER_CALL 1 |
  | `socialfetch#v1/tiktok/profiles/{handle}/videos` | `GET /v1/tiktok/profiles/{handle}/videos` | PER_CALL 1 |
  | `socialfetch#v2/instagram/profiles/{profile}` | `GET /v2/instagram/profiles/{profile}` | COMPOSITE: `lookup` 1, `recent_media` 1, `about` 1 |
  | `socialfetch#v2/instagram/profiles/{profile}/media` | `GET /v2/instagram/profiles/{profile}/media` | PER_CALL 1 |
  | `socialfetch#v1/youtube/channel` | `GET /v1/youtube/channel` | PER_CALL 1 |
  | `socialfetch#v1/youtube/channels/videos` | `GET /v1/youtube/channels/videos` | PER_CALL 1 |
  | `socialfetch#v1/twitter/profiles/{handle}` | `GET /v1/twitter/profiles/{handle}` | PER_CALL 1 |
  | `socialfetch#v1/twitter/profiles/{handle}/tweets` | `GET /v1/twitter/profiles/{handle}/tweets` | PER_CALL 1 |

- **Billing**: the rates are the vendor's `x-socialfetch-pricing` per
  operation (also `https://www.socialfetch.dev/pricing.json`). Each run is
  charged what `meta.creditsCharged` says (design D27); each model is only
  a check against it. A completed lookup is charged even when
  `data.lookupStatus` is `private` or `not_found`. Errors are not charged:
  400, 401, 402, 500, 502 and 503, which matches the engine charging
  nothing for any non 2xx. 500 `internal_error` and 502 `lookup_failed`
  can be retried with backoff, and 503 `temporarily_unavailable` after a
  short wait (Social Fetch errors guide). Instagram profile's extras are charged only when returned, so its
  evidence counts a non null `recentMedia` and `about`.
- **Inputs**: strict zod mirrors of each operation's parameters, optionality
  only. Instagram profile's `include` is an array joined to one comma
  separated value in `input.toRequest`, as the vendor documents.
- **Fixtures**: provider level chains recorded from live Social Fetch
  responses with the repo's recorder (each route, a not found TikTok
  handle and a 401), trimmed to a few items and anonymised: account ids,
  request ids and signed URL tokens replaced with fake values. The 402
  and 502 cases cannot be triggered on demand, so they are hand built
  from the documented error envelope, and their descriptions say so.
- **openspec/changes/add-connector-socialfetch**: this proposal, the spec
  delta and tasks; no `design.md` (no schema, engine or compiler change, no
  new Unit, no new category).

## Capabilities

- `socialfetch-connector`.

## Non-goals

- TikTok videos' `hostMedia` option (+2 credits per hosted file, up to
  24): left out so the route stays one flat credit; the strict schema
  rejects the key. It can follow as a composite line.
- Every other Social Fetch route (search, comments, transcripts, other
  platforms): later changes, one route family at a time.
- The x402 keyless payment path: Monid calls with the key only.

## Impact

New connector tree, `connectors/ids.lock.json` entries and this change
folder only. The existing `tiktok`, `instagram`, `twitter` and `youtube`
category leaves fit, so `connectors/categories.ts` is unchanged. No
schema, engine or compiler change; version stays.
