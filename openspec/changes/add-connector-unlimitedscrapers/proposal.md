# Proposal: add-connector-unlimitedscrapers

## Why

[UnlimitedScrapers](https://unlimitedscrapers.com) is a TikTok scraper API:
public profiles, posts, followers, following, videos, comments and
replies, music, hashtags and search as clean JSON over fifteen simple
GETs. Submitted by the vendor. The connector calls the public API's v2
(https://api.unlimitedscrapers.com/v2, described by the vendor's OpenAPI
3.1 spec at https://api.unlimitedscrapers.com/openapi.json), whose `data`
is TikTok's own objects with every field TikTok returns. Monid pays a flat
$0.0005 per successful call on every endpoint, empty results included;
errors are free. It fills the
`tiktok` category with a provider that covers the whole public TikTok read
surface.

## What Changes

- **connectors/unlimitedscrapers** — provider
  (`presets.auth.header("x-api-key")` on
  one `BASE_URL` constant in `provider.ts`, the public
  `https://api.unlimitedscrapers.com/v2`) + 15 endpoints on the vendor paths
  `tiktok/user/{posts,profile,followers,following}`,
  `tiktok/video`, `tiktok/video/comments`,
  `tiktok/video/comment/replies`, `tiktok/music`,
  `tiktok/music/videos`, `tiktok/search/{videos,users,suggestions}`,
  `tiktok/hashtag/search`, `tiktok/hashtag`, `tiktok/hashtag/videos`,
  whose ids (`endpoint`) are the names Monid's hosted catalog already
  serves for the same calls: `tiktok/{profile,profile-videos,followers,
  following,video,comments,comment-replies,song,song-videos,
  search-keyword,search-users,search-suggestions,hashtags,hashtag,
  search-hashtag}`, so one capability keeps one id.
  One `default` pool in US dollars; the provider declares one flat
  `PER_CALL` model at $0.0005, so every successful call settles $0.0005
  whatever it returned (an empty page included) and every error settles
  nothing. The vendor's `credits_used`/`credits_remaining` (the operator's
  own account, 1 credit per successful call) are stripped by
  `consolidate` and not claimed, so the vendor-side balance never moves
  what a Monid caller pays.
  Every endpoint takes `raw` (TikTok's untouched answer) and `fields`
  (`full`, the default, or `clean` for the compact v1 shape), and
  documents its output with a loose `output.schema` (typed TikTok fields,
  every object loose, any record accepted, so validation cannot fail a
  paid run).
  Provider-level `output.fromError` digests the vendor's
  `{ok: false, error: {code, message, retryable}}` envelope: errors about
  the caller's request or the TikTok target keep `message`, `code` and
  `retryable`, with vendor paths in `message` rewritten to endpoint names;
  every other code describes the operator's own vendor account (one key
  serves every caller) and becomes a neutral `provider_unavailable`.
- **Shared schema** — `schema/common.ts` holds the query fragments two or
  more endpoints use (username, user_id, sec_user_id, video_id, url,
  cursor, count, query, raw, fields, hashtag, ch_id, music_id);
  `schema/outputs.ts`
  holds the output documentation. Every query object is
  `.strict()`.
- **Fixtures** — synthetic only (`synthetic-` prefix; placeholder values,
  no real account data): one happy chain per endpoint plus one
  provider-level error chain.
- **ids.lock.json** — the 15 new ids.
- **openspec/changes/add-connector-unlimitedscrapers** — this proposal; no
  `design.md` (no schema/engine contract change, no new Units).

## Capabilities

- `unlimitedscrapers-connector`.

## Non-goals

- `/v1/usage` and `/v1/health` (account plumbing, not agent capability).
- The vendor's v1 (`/v1/tiktok/*`, the compact shape): v2 with
  `fields=clean` returns the same shape.
- The vendor's MCP endpoint (`/mcp`) — same calls, already covered.
- `search_id` on `search/videos` and `hashtag/search`: the opaque cursor
  already carries the search session (Monid's hosted adaptor omits it
  too).
- Enforcing `query`'s 200-byte cap: the compiled JSON Schema counts
  characters and `.refine` does not survive compilation, so the schema
  caps 200 characters and the description states the byte cap; a longer
  query is the vendor's free 400.

## Impact

New connector tree only; no schema/engine/compiler changes — version
stays.
