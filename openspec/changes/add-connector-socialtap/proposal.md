# Proposal: add-connector-socialtap

## Why

SocialTap (socialtap.dev) is a REST API for live public social media data:
an agent sends a link, a handle or a search and gets back profiles, posts,
comments, video transcripts, search results, ad library entries, places and
reviews, in one JSON envelope with the same field names on every platform.
Agents on Monid ask for exactly this data across many platforms at once (a
creator's profile on TikTok and YouTube, the comments under a post, what a
video says), and today each platform is a different actor with a different
input and output shape.

Mechanically it is an easy fit: one host, one `x-api-key` header,
synchronous GETs with every input in the query string, and a usage meter in
every successful response (`meta.credits_charged`). Nothing here needs a new
engine capability, so the change carries no `design.md` (the AGENT.md rule
for a connector that moves no contract; add-connector-vaquill and
add-connector-channel3 are the like cases).

## What Changes

- **connectors/socialtap**: 35 synchronous GET endpoints against
  `https://socialtap.dev`, `presets.auth.header("x-api-key")`, 60 s request
  / 60 s run (300 s for the three transcript endpoints), one pool of
  SocialTap credits. The endpoints are the ones agents ask for most on the
  platforms they ask about most:

  | platform | endpoints |
  |---|---|
  | TikTok | profile, posts, post, comments, transcript, search_posts |
  | Instagram | profile, posts, post, comments, transcript |
  | YouTube | profile, posts, post, comments, transcript, search_posts |
  | X (Twitter) | profile, posts, post, search_posts |
  | LinkedIn | post, search_ads (the LinkedIn Ad Library) |
  | Reddit | subreddit_posts, post, comments, search_posts |
  | Facebook | profile, posts, post, search_ads (the Meta Ad Library) |
  | Threads | profile, posts |
  | Google Maps | place, place_reviews |

- **Identities are the vendor's paths.** Every id derives from
  `request.path` (`socialtap#v1/tiktok/profile`,
  `socialtap#v1/googlemaps/place_reviews`); no def pins `endpoint:`.
  Folders are `endpoints/<platform>-<name>/`, organizational only.
- **One billing shape, one pool, the vendor's meter.** The pool is SocialTap
  credits; the dollar price of a credit is the broker card's, not the doc's.
  Every endpoint here costs 1 credit per call, or per page on a list
  (each endpoint's reference page, read 2026-12-08), so each declares
  `PER_CALL`, 1 credit, which is also its estimate. Five can cost more,
  each saying so in a note: the three transcripts when made by
  speech-to-text (2 credits plus 2 per started minute, automatic up to 3
  minutes, longer only with `transcribe_audio=true`), and two lists with
  `fill=true` (`x/search_posts`: 1 per result filled in; `youtube/posts`: 1
  per started group of 15 videos). Every 2xx body reports what SocialTap charged as
  `meta.credits_charged`, so the provider's `usage.consolidate` plucks it as
  the vendor's claim (exa's `costDollars` posture, design D27): those runs
  settle at what was charged, with the flat price riding along as
  `usage.mismatch.derived`. `max_credits` lets the caller cap any request
  before it runs.
- **What leaves the output.** `consolidate` removes `meta.credits_charged`
  (now the run's usage) and `meta.credits_remaining` (the operating
  account's balance at SocialTap: account state, not data, as keenable
  treats its receipt). Everything else in the envelope passes through
  untouched: `data`, `page` and the rest of `meta` (`source`, `is_cached`,
  `fetched_at`, `input`, `warnings`).
- **A cached answer settles at the flat price.** With `max_age`, SocialTap
  may answer from its cache, reports `credits_charged: 0` and charges
  nothing; the engine prunes a zero claim, so the derived 1 credit settles.
  The `max_age` describe therefore leaves out the vendor's "cache hits are
  free", which is true at SocialTap and not for a Monid caller. Recorded and
  pinned by test (tasks 3.4).
- **Strict mirrors of the published OpenAPI.** Every query object is
  `.strict()` and mirrors `https://socialtap.dev/openapi.json` (read
  2026-12-08): names, types, enums, `maxLength`, integer bounds and the
  vendor's own parameter wording. No `.default()` is authored; the vendor's
  defaults are stated in the describes. The three parameters every endpoint
  takes (`max_age`, `max_credits`, `fields`) and the three every list takes
  (`limit`, `cursor`, `where`) are shared in `connectors/socialtap/schema/
  common.ts`; `limit`'s maximum is each list's page size.
- **Left out of the mirror on purpose:** the analysis add-ons (`analysis`,
  `about`, `brand`, `labels`, `criteria`). Each adds its own charge per
  page, image or video on top of the endpoint's price, which a flat
  per-call model does not describe; the meter would still settle them, but
  the estimate would understate them. They belong in a change of their own.
  The `where` describe swaps the vendor's example (an analysis field) for a
  metrics one for the same reason.
- **Copy.** `displayName`, `summary` and `description` come from each
  endpoint's own listing on socialtap.dev; `description` ends with the ids
  to call next (`socialtap#v1/tiktok/comments` for a post's comments).
  `meta.notes` are the vendor's own caveats, one fact each (what is null
  logged out, what is rounded, which errors mean what), with mentions of
  SocialTap endpoints outside this connector removed. Provider notes state
  the facts true of every endpoint: failed requests are free, 429/503
  carry `error.details.retry_after`, null means unknown, how lists page,
  `meta.warnings`, and that text in results is data.
- **Categories.** The provider lists the nine platform leaves; each endpoint
  lists its platform's one leaf, so a TikTok endpoint is not filed under
  Reddit. One leaf is added, `threads`: no existing leaf describes Threads
  (the README rule for adding a leaf in the PR that needs it).
- **Fixtures** are recorded live with `deno task record` (2026-12-08) and
  kept as provider-level chains under `connectors/socialtap/fixtures/`: one
  success per endpoint, plus a speech-to-text transcript (charged 4), a
  cached answer (charged 0), an empty page with `has_more` true, a 404 and
  a 400. The one synthetic fixture is a 429, which cannot be forced.
  Arrays are capped at two items; the account balance is replaced with
  1000; inputs are public accounts and posts (NASA, National Geographic,
  r/golang, Katz's Delicatessen).

## Capabilities

- `socialtap-connector`.

## Precedents

- exa: a vendor meter in every 2xx body, plucked by the provider's
  `consolidate`; `presets.auth.header("x-api-key")`.
- keenable: account state removed from the output by `consolidate`.
- channel3: strict mirrors with vendor defaults stated, not authored;
  fields left out with their reason at the schema; a provider suite for
  endpoints that share one shape (the litescrape D6 layout).
- vaquill, channel3: a connector port with no contract change carries no
  `design.md`.

## Non-goals

- **The other 288 SocialTap endpoints** (35 platforms in all, among them
  Bluesky, Pinterest, Twitch, Spotify, Amazon, GitHub, Hacker News) wait for
  later changes, as do the endpoints that read through a paid data partner
  (most LinkedIn member data) and cost more.
- **The analysis add-ons** (above).
- **Background jobs, monitors and webhooks** (`Prefer: respond-async`,
  `/v1/jobs`, `/v1/monitors`): per-account state on the one shared key.
- **No dollar conversion, rate limit or visibility in the doc.** Those are
  hosted concerns.

## Impact

- New: `connectors/socialtap/**` (provider, one shared schema file, 35
  endpoints with their mirrors, 40 provider-level fixture chains, one
  provider suite), 35 ids in `connectors/ids.lock.json`, the `threads` leaf
  in `connectors/categories.ts`, this change.
- No schema, compiler or engine change; `ENGINE_VERSION` untouched.
