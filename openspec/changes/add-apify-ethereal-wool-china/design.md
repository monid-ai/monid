# Design: add-apify-ethereal-wool-china

Decision record for the five ethereal_wool actors. The precedent is the
apify connector itself (`connectors/apify/provider.ts`, D24–D29) and
add-apify-johnvc-actors. Each entry below names a choice that a reviewer
could question. Everything else follows the existing apify docs.

## D1 — Multi-mode actors are narrowed to their proven mode

Three of the actors are multi-mode: wechat-channels-scraper (an
`operation` switch), bilibili-scraper (a `mode` switch), and weibo-scraper
(`profileUrls` / `postUrls` switch it to a structured export). On
2026-12-16, telemetry showed the following:

- The newer modes had no production runs.
- WeChat `videoComments` ended FAILED in 2 of 2 runs, after the rows
  before the failure were already charged.
- Bilibili danmaku by video URL failed 1 of 2 runs.

So each binding pins the switch to its proven mode (`z.enum([...])` with
that one value as the default). Each binding also `.omit()`s the other
modes' own inputs and is `.strict()`. A caller who passes one of those
inputs gets INVALID_INPUT before the wire, and the input is never quietly
forwarded. The precedent is `apollo#people/match`, which omits its
asynchronous channels and is strict. The mirrors in `schema/inputs.ts`
stay complete, so a later change can offer another mode by deleting
lines from the omit list.

## D2 — Transcripts estimate the per-video minimum

Both transcript actors charge `transcript_minute` right after each row
is stored. The count is `max(1, ceil(durationSec / 60))`
(`_billable_minutes` in each actor's `src/main.py`). Before a run, a
duration is unknowable, so the estimate is the actor's floor: one minute
per URL. This is a floor, not a cap: a 10-minute video settles at 10. The
evidence reads `durationSec` from each stored row. Skipped URLs store no
row, so they bill nothing.

## D3 — The platform-default keyword is documented, not overridden

Three actors publish a schema `default` on `searchKeywords`:

- wechat-channels-scraper: `["美食"]`
- bilibili-scraper: `["编程"]`
- weibo-scraper: `["美食"]`

Apify fills in that default when the field is omitted. So a WeChat call
that wants only `videoIds` also runs a 美食 search, unless it passes
`searchKeywords: []`, and that search spends the same `maxItems` budget.
Overriding the default at the binding would mean the binding no longer
matches the actor's own published behaviour, which D25 forbids. Instead,
each doc's notes say to pass an empty list. The actor-side fix is to make
the value a prefill instead of a default. It is a publisher follow-up
(task 5.2).

## D4 — Run timeout is the actor's published default

Each actor publishes `defaultRunOptions.timeoutSecs` 3600. Observed runs
exceed the provider's 300 s budget: a 208-row WeChat search took 956 s,
and a transcript run downloads and transcribes every video in turn. So
each doc sets `timeouts.runMs: 3_600_000`. The precedents are
`johnvc/apple-app-store-reviews-api` and `johnvc/naver-search-api`.

## D5 — Platform category leaves

The four platforms get leaves next to `youtube` and `tiktok`. The
transcript endpoints take only the platform leaf, like the existing
YouTube and TikTok transcript docs. The `speech` leaf belongs to TTS and
voice endpoints.

## D6 — The paid-plan notice row is not billed

A free-plan Apify user's run stops at the actor's paid-plan gate before
any upstream call. Since 2026-12-16 the gate stores exactly one row
(`src/paid_gate.py` `refuse_free_plan_run`):
`{error: "PAID_PLAN_REQUIRED", message, upgradeUrl, actor}`. It charges
no event. The provider's default evidence counts every dataset item, and
the transcript floor of one minute would count the row too. So every doc
carries its own evidence fn, and each fn skips rows whose `error` is
`PAID_PLAN_REQUIRED`. Monid's paying account never reaches the gate, so
this only keeps the bill exact if the account ever drops to the free
plan. The actors store no other error rows: a failed lookup stores
nothing.
