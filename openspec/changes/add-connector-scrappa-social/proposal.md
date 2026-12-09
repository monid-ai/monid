# Proposal: add-connector-scrappa-social

## Why

This change builds on `add-connector-scrappa` (part 1, upstream PR #356).
Part 1 carries 38 endpoints and no social media. The public Monid
rankings show that agents mostly call social-media data (TikTok,
Instagram, LinkedIn, X) and "scrape a web page as markdown". Scrappa
serves exactly these sources behind the same host and the same key, so
part 2 adds them without any change to the provider's mechanics.

## What Changes

- **connectors/scrappa**: 42 new endpoints (80 in total) on the part-1
  provider. They inherit its auth, the `X-Credits-Charged` settle, the
  boolean rewrite and the error digest unchanged.
  - TikTok (9): `tiktok/user/profile`, `tiktok/user/posts`, `tiktok/video`,
    `tiktok/comments/list`, `tiktok/feed/search`, `tiktok/user/search`,
    `tiktok/challenges/posts`, `tiktok/trending/hashtags`,
    `tiktok/transcript`.
  - Instagram (5): `instagram/user`, `instagram/user/posts`,
    `instagram/user/reels`, `instagram/post`, `instagram/post/comments`.
  - X (4): `x-twitter/profile`, `x-twitter/user/tweets`, `x-twitter/tweet`,
    `x-twitter/tweet/conversation`.
  - Facebook (3) and the Meta Ad Library (2): `facebook/page`,
    `facebook/profile/feed`, `facebook/post`,
    `facebook-ad-library/search`, `facebook-ad-library/advertisers`.
  - Reddit (7): `reddit/search/posts`, `reddit/subreddit/posts`,
    `reddit/post/comments`, `reddit/subreddit`, `reddit/search/subreddits`,
    `reddit/user/profile`, `reddit/user/posts`.
  - Threads (2), Bluesky (3): `threads/profile`, `threads/search`,
    `bluesky/profile`, `bluesky/search-posts`, `bluesky/user-posts`.
  - LinkedIn (1): `linkedin/company/posts`.
  - Web (4): `web-scraper` (a page as markdown or JSON),
    `web-scraper/map`, `web-scraper/crawl` (a `POST` with a JSON body),
    `web-scraper/impressum`.
  - Pinterest (1), Telegram (1): `pinterest/search`,
    `telegram/channels/{username}/posts`.
- **Identities are the vendor's paths**, as in part 1. No rename of a
  part-1 id.
- **Provider text.** `provider.ts` `meta.summary`, `meta.description` and
  `meta.categories` now cover social media and web scraping. No behavior
  of the provider changes.
- **One more endpoint overrides the card.** `web-scraper/crawl` is
  `PER_UNIT·PAGE`: the vendor draws one credit per page fetched over HTTP
  and three per page that needed a browser. The estimate is the pages
  asked for (`limit`, default 10), the evidence the stated charge, as on
  `maps/reviews`.
- **One endpoint answers text.** `web-scraper` with
  `response_type=markdown` answers `text/markdown`, not JSON. The engine
  decodes the body JSON-first: a markdown page arrives as a string, but a body
  that is itself valid JSON (for example `123`) arrives as that value and an
  empty body arrives as `null`.
- **Strict mirrors**, generated from the vendor OpenAPI (read 2026-12-09),
  optionality only. Array parameters keep the vendor's `[]` key
  (`hashtags[]`). The sort-data parameters of the Ad Library search are
  not mirrored.
- **Categories.** One leaf is added to `connectors/categories.ts`:
  `social-media`, for the networks without a leaf of their own (Threads,
  Bluesky, Pinterest, Telegram).
- **Fixtures** are recorded live with the dedicated Scrappa account.
  Targets are public brands and public figures (`NASA`, `TikTok`,
  `spez`, `zuck`, `durov`, `bsky.app`, `nike`, `microsoft`). The handles,
  names, ids, avatars and bios of every other account (commenters,
  repliers, search hits, reposters) are replaced with placeholders, and
  `@mentions` and e-mail addresses in text are masked.

## Dropped after a live check (2026-12-09)

- `x-twitter/search/tweets` and `x-twitter/search/users`: the vendor
  answered a retryable 503 (the upstream mirror was down).
- `linkedin/post`: the vendor answered 503 `linkedin_post_auth_wall`.
- `twitch/channel`: an offline channel is a free 200, so the usage card
  cannot be demonstrated on a stable target.
- Nothing built on Google web search: not `linkedin/search` and
  `linkedin/posts/search` (both read Google), and none of the
  `search*` family.

## Non-goals

- The other social operations (followers and following lists, stories,
  Marketplace, Telegram search, Snapchat, Kick and the rest of Twitch).
- Any engine, schema or `config.yml` change. `deno task version:check` is
  clean.
- Part 3 (travel, e-commerce, real estate, finance, reviews).

## Impact

- New: `connectors/scrappa/endpoints/{tiktok,instagram,x-twitter,facebook,
  facebook-ad-library,reddit,threads,bluesky,pinterest,telegram,web}/`,
  `linkedin/linkedin-company-posts`,
  `openspec/changes/add-connector-scrappa-social/`.
- Edited: `connectors/scrappa/provider.ts` (text and categories),
  `connectors/scrappa/provider.test.ts` (rate table, id count, crawl
  estimate), `connectors/scrappa/test-inputs.json`,
  `connectors/categories.ts` (one leaf), `connectors/ids.lock.json` (the
  42 ids).
