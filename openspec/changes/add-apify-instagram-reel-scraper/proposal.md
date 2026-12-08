# Proposal: add-apify-instagram-reel-scraper

## Why

Monid's apify connector carries five Instagram actors (api, hashtag, post,
profile, search), but no endpoint dedicated to reels. TikTok and YouTube
each have a video endpoint that returns the video's engagement and a
transcript of its audio (`clockworks/tiktok-video-scraper`,
`streamers/youtube-scraper`); Instagram has none. Apify's own
`apify/instagram-reel-scraper` fills that gap: reels by profile or by URL,
with plays, likes, comments, duration, music, and optional share counts and
transcripts. It is maintained by Apify and used by 32,656 users in the last
30 days (`/v2/acts/apify~instagram-reel-scraper`, 2026-12-08).

The actor is `PAY_PER_EVENT` with a published Business-tier card, so it is
pure endpoint data under the existing provider lifecycle.

## What Changes

- **One endpoint**, `apify#apify/instagram-reel-scraper`, under
  `connectors/apify/endpoints/instagram/`. `request.path` carries the
  actor's slug; the doc pins the published card at the Business-tier
  (GOLD) rates read from `/v2/acts/{id}` `pricingInfo` on 2026-12-08:
  `actor-start` (flat $0.001), `reel` ($0.001 per reel), `shares-count`
  ($0.004 per reel, input-gated) and `transcript` ($0.027 per started
  minute per reel, input-gated).
- **Scaffolded mirrors.** `schema/inputs.ts` and `schema/output.ts` are the
  scaffold's output from the actor's published input schema and dataset
  fields, with identifier keys unquoted.
- **The binding** requires `resultsLimit` (the actor's absent limit is
  unbounded), materializes the actor's verified published defaults for
  the two add-on gates (`includeSharesCount`, `includeTranscript`, both
  false), and narrows `includeDownloadedVideo` to `false`: the
  `video-download` event bills per started megabyte, and the actor's
  dataset publishes no file size to settle it from. `videoUrl` still links
  each reel's video.
- **One drift-suite entry** (`scripts/drift/apify.ts`): `video-download` in
  the EXCLUDED map for this doc, with that reason.
- `test-inputs.json` row (public input only); `CHAIN_COUNTS` row;
  `ids.lock.json` (+1); estimate spot checks for both add-ons and for the
  rejected download.

## Capabilities

- `apify-connector`.

## Non-goals

- The per-megabyte video download. It can join once the actor publishes a
  file size per reel (or a unit for bytes is added to the schema).
- No live tests; no new fixtures — the provider's shared chains serve the
  new doc.

## Impact

One new endpoint tree, one drift-suite EXCLUDED entry. No engine,
`shared/`, `config.yml`, category or `ENGINE_VERSION` change (the
`instagram` category leaf already exists).
