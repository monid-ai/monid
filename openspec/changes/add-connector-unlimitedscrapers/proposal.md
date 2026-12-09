# Proposal: add-connector-unlimitedscrapers

## Why

[UnlimitedScrapers](https://unlimitedscrapers.com) is a TikTok scraper API:
public profiles, posts, followers, following, videos, comments and
replies, music, hashtags, search and the For You feed as clean JSON over
sixteen simple GETs. Submitted by the vendor, who runs a deployment
dedicated to Monid (same paths and envelope as the public
https://api.unlimitedscrapers.com/v1) priced per endpoint at $0.0002 to
$0.0009 per call, with empty results and errors free. It fills the
`tiktok` category with a provider that covers the whole public TikTok read
surface.

## What Changes

- **connectors/unlimitedscrapers** — provider
  (`presets.auth.header("x-api-key")` on
  one `BASE_URL` constant in `provider.ts` — the Monid deployment's
  origin) + 16 endpoints:
  `tiktok/user/{posts,profile,followers,following}`,
  `tiktok/video`, `tiktok/video/comments`,
  `tiktok/video/comment/replies`, `tiktok/feed`, `tiktok/music`,
  `tiktok/music/videos`, `tiktok/search/{videos,users,suggestions}`,
  `tiktok/hashtag/search`, `tiktok/hashtag`, `tiktok/hashtag/videos`.
  One `default` pool ("UnlimitedScrapers credits", $0.0001 each); every
  endpoint is leaf `PER_UNIT` (`RESULT`) at its own card: 9 credits
  (`music`, `search/videos`, `search/suggestions`, `hashtag/search`,
  `hashtag`), 7 (`feed`), 5 (`user/followers`, `user/following`,
  `video`, `video/comment/replies`, `music/videos`, `hashtag/videos`),
  4 (`user/posts`, `video/comments`, `search/users`), 2
  (`user/profile`). The vendor's `credits_used` meter is authoritative,
  0 included: the provider `consolidate` claims it as-is (and strips
  `credits_used` and `credits_remaining`, the operator's balance), and the
  provider `evidence` counts the call 1 when the meter is positive, 0 when
  it reads 0 (an empty result — the engine prunes a zero claim to the
  fold, so the fold must be 0 too), and 1 when it is missing (the card
  settles). Provider-level `output.fromError` digests the vendor's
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
