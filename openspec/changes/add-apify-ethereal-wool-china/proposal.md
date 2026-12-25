# Proposal: add-apify-ethereal-wool-china

## Why

None of the 64 apify endpoints carries data from the big Chinese content
platforms: Douyin, Bilibili, Weibo, WeChat Channels, and Xiaohongshu
(RedNote). The one China touchpoint in the whole catalog is search1api's
`search`, which can send a query to the WeChat or Bilibili engine and
returns links only. It gives no structured rows (videos, accounts,
comments) and no transcripts. The Apify Store user `ethereal_wool` (Hao
Du, an individual developer, who is also the author of this change)
publishes pay-per-event actors for these platforms. This change ports
five of them, covering four platforms: every actor and mode whose
production runs have not failed and whose live build is healthy.

Usage is still small, so this change does not claim the rating-and-usage
bar used for add-apify-johnvc-actors. Its case is coverage. The public
Store stats (`/v2/acts/{id}` `stats`, read 2026-12-16) are below. The
last two columns come from the publisher's own run telemetry for the same
30 days, leaving out the publisher's account and one fleet-wide smoke
account.

| actor | all-time users | 30-day runs (Store) | 30-day external runs | external SUCCEEDED runs with rows |
| --- | --- | --- | --- | --- |
| wechat-channels-scraper | 41 | 38 (2 FAILED) | 37 | 34 |
| douyin-transcript-scraper | 145 | 595 (0 FAILED) | 154 | 0 (all free plan, see below) |
| weibo-scraper | 20 | 5 (0 FAILED) | 0 | — |
| bilibili-scraper | 8 | 5 (0 FAILED) | 0 | — |
| bilibili-transcript-scraper | 8 | 5 (0 FAILED) | 0 | — |

Some of these actors pay for an upstream data source on every run. Each
of those carries a paid-plan gate. When a free-plan Apify user starts a
run (`APIFY_USER_IS_PAYING` is not `1`), the run stops before any upstream
call and ends SUCCEEDED without charging anything. The zero-row runs
above are that gate. Since 2026-12-16 the gate also stores one notice
row (`error: "PAID_PLAN_REQUIRED"`), so that a pipeline can see why it
got no data. That row is not charged, and the evidence fns skip it (D6).
A paying account, such as Monid's, passes the gate. A free-plan drill
account gets only the notice row.

The telemetry also gives a production cross-check of the evidence fns:

- `result` actors: on every SUCCEEDED run in the window, the charged
  `result` count equals the stored row count, with one exception. Two
  WeChat runs stored 208 and 202 rows but charged 201. Those runs hit
  the caller's own Apify max-charge cap: Apify refuses charges past the
  cap, and the actor still stores the rows it has already fetched. The
  apify provider sets no max-charge cap on its runs, so this cannot
  happen for Monid.
- Transcript actors: the charged `transcript_minute` count is never below
  the row count.

wechat-channels-scraper's two FAILED runs were both `videoComments`, and
this change does not offer that path (D1).

Every actor is `PAY_PER_EVENT` with a published Business-tier card. That
makes each one pure endpoint data under the existing provider lifecycle,
with no change to the engine, compiler, or drift suite.

## What Changes

- **5 endpoints under `connectors/apify/endpoints/`**, in the new platform
  groups `douyin`, `bilibili`, `weibo`, and `wechat`. Ids are
  `apify#ethereal_wool/<slug>`, and `request.path` is
  `/v2/acts/ethereal_wool~<slug>/runs`. Each doc pins the WHOLE published
  card (D29) at the rate read from `/v2/acts/{id}` `pricingInfo` on
  2026-12-17 (the Douyin transcript price was cut from $0.025 that day):
  - two transcript actors: `transcript_minute` $0.005 per started minute of
    audio (Douyin) and $0.025 (Bilibili);
  - wechat-channels-scraper: `result` $0.01 per row, plus `video-detail`
    $0.02 per videoDetail row;
  - bilibili-scraper and weibo-scraper: `result` $0.01 per row.
- **Scaffolded mirrors.** Each actor's `schema/inputs.ts` is the
  scaffold's output from the published input schema. It was fetched
  token-free from the public build endpoint, and its keys are unquoted.
  The actors publish no `storages.dataset.fields`, so the docs carry no
  `output.ts`, like 27 of the existing apify docs.
- **Mode narrowing at the binding (D1).** Three actors are multi-mode:
  wechat-channels-scraper, bilibili-scraper, and weibo-scraper. Each one
  is offered only in the mode its production runs prove. The other
  modes' inputs are `.omit()`-ted and the binding is `.strict()`, so
  those inputs are rejected before the wire.
- **Deduced estimates (D25).**
  - Search actors: the required or defaulted `maxItems` cap.
  - Transcripts: one started minute per URL, which is the actor's own
    per-video minimum (D2).
  - Composite WeChat card: `video_detail` is capped by both `videoIds`
    and `maxItems`.
- **Evidence.** Every doc carries its own evidence fn, and each one skips
  the uncharged paid-plan notice row (D6). The transcript docs read
  `durationSec` per row and bill `max(1, ceil(sec / 60))`. The WeChat
  doc counts videoDetail rows on its second line.
- **`timeouts.runMs` of 3600 s** on every doc, which is the actor's
  published `defaultRunOptions.timeoutSecs` (D4).
- **Four category leaves**: `douyin`, `bilibili`, `weibo`, `wechat`.
  These are platform leaves, like `youtube` and `tiktok`, so the
  transcripts take the platform leaf only.
- **Wiring and tests.**
  - `test-inputs.json` rows.
  - A `CHAIN_COUNTS` row for the composite WeChat doc.
  - Estimate spot checks.
  - A rejection test for the narrowed bindings, with in-scope twins.
  - An evidence test: the notice row bills nothing, a 125 s transcript
    bills 3 minutes, and a videoDetail row bills both WeChat lines.
  - `ids.lock.json` (+5, nothing else).

## Capabilities

- `apify-connector`.

## Non-goals

- The actors' other modes are not offered yet:
  - WeChat Channels feeds, comments, and share links;
  - Bilibili listing, detail, popular, danmaku, and creator uploads;
  - Weibo profile and thread export.

  They can be added when their production runs are steady.
- These actors are left out:
  - `xiaohongshu-video-transcript-scraper`: on 2026-12-16 its upstream
    note-detail route answered HTTP 400, and the live build failed its
    smoke run. It can follow once a fixed build passes.
  - `wechat-official-account-scraper`: its only run in 30 days FAILED.
  - `douyin-comments-scraper`: no runs in 90 days.
- No `usage.consolidate`. The apify provider settles on the declared card.
- No live tests and no new fixture files. The provider's shared chains
  serve every new doc; the evidence test edits the dataset page of the
  shared run-succeeded chain in memory.

## Impact

This change adds 5 endpoint trees and 4 category leaves, along with test
rows and tests. It makes no change to the engine, `shared/`, `scripts/`,
`config.yml`, or `ENGINE_VERSION`.
