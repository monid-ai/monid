# Proposal: add-connector-unlimitedscrapers

## Why

[UnlimitedScrapers](https://unlimitedscrapers.com) is a TikTok scraper API:
public profiles, posts, followers, following, videos, comments and
replies, music, hashtags, search and the For You feed as clean JSON over
sixteen simple GETs. Flat pricing: 1 credit ($0.0005) per successful call,
errors never charged (https://unlimitedscrapers.com/llms.txt). Submitted by
the vendor. It fills the `tiktok` category with a provider that covers the
whole public TikTok read surface at one flat per-call price.

## What Changes

- **connectors/unlimitedscrapers** — provider
  (`presets.auth.header("x-api-key")` on
  `https://api.unlimitedscrapers.com/v1`) + 16 endpoints:
  `tiktok/user/{posts,profile,followers,following}`,
  `tiktok/video`, `tiktok/video/comments`,
  `tiktok/video/comment/replies`, `tiktok/feed`, `tiktok/music`,
  `tiktok/music/videos`, `tiktok/search/{videos,users,suggestions}`,
  `tiktok/hashtag/search`, `tiktok/hashtag`, `tiktok/hashtag/videos`.
  Every endpoint is leaf `PER_CALL` at 1 credit; one `default` pool
  ("UnlimitedScrapers credits", $0.0005 each). A provider-level
  `consolidate` claims the vendor's `credits_used` meter and strips both
  `credits_used` and `credits_remaining` (the operator's balance) from the
  payload. Provider-level `output.fromError` digests the vendor's
  `{ok: false, error: {code, message, retryable}}` envelope.
- **Shared schema** — `schema/common.ts` holds the query fragments two or
  more endpoints use (username, user_id, video_id, url, cursor, count,
  query, raw, hashtag, ch_id, music_id). Every query object is
  `.strict()`.
- **Fixtures** — synthetic only (`synthetic-` prefix; placeholder values,
  no real account data): one happy chain per endpoint plus one
  provider-level error chain.
- **ids.lock.json** — the 16 new ids.
- **openspec/changes/add-connector-unlimitedscrapers** — this proposal; no
  `design.md` (no schema/engine contract change, no new Units).

## Capabilities

- `unlimitedscrapers-connector`.

## Non-goals

- `/v1/usage` and `/v1/health` (account plumbing, not agent capability).
- The vendor's MCP endpoint (`/mcp`) — same calls, already covered.

## Impact

New connector tree only; no schema/engine/compiler changes — version
stays.
