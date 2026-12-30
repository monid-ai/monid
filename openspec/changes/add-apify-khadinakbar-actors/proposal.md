# Proposal: add-apify-khadinakbar-actors

## Why

Monid's apify connector has no endpoint for several platforms agents ask
for (AliExpress, Etsy, Myntra, Telegram, Pinterest, Bluesky, VK,
GitHub, CarGurus, ImportYeti, USPTO trademarks, Google Patents), and two
listed reddit/x endpoints no longer run: `crawlerbros/reddit-comment-scraper`
answers 404 and `kaitoeasyapi/premium-x-follower-scraper-following-data`
answers 410 Gone. This change adds 25 Apify Store actors published by
`khadinakbar` that cover those gaps, including a reddit posts-and-comments
actor and an X search actor that sit side by side with the broken ones.

Every actor is `PAY_PER_EVENT` with a published GOLD-tier card, so each one
is pure endpoint data under the existing provider lifecycle, following the
pattern of `add-apify-johnvc-actors` and merged PR #64.

## What Changes

- **25 endpoints under `connectors/apify/endpoints/`**, ids
  `apify#khadinakbar/<slug>`, `endpoint` `/khadinakbar/<slug>`,
  `request.path` `/v2/acts/khadinakbar~<slug>/runs`. Groups: `aliexpress`,
  `amazon`, `bluesky`, `cargurus`, `etsy`, `github`, `google`, `importyeti`,
  `instagram`, `jobs`, `myntra`, `pinterest`, `reddit`, `telegram`, `tiktok`, `uspto`, `vk`, `walmart`, `x`.
- **Whole card pinned at GOLD.** Every published event is a line, each
  carrying `// vendor charge event: "<eventName>"` and the doc carrying
  `// pricingInfo <date> GOLD tier`. Start events are `PER_CALL`; per-row
  events are `PER_UNIT` with `Unit.RESULT`.
- **Bounded knobs.** Every cost knob is floored, capped and defaulted at the
  binding so the estimate is deducible (D25). Paid add-ons default off.
  `amazon-bestsellers-scraper` `trackChanges` defaults to false.
- **Multi-metered docs** declare `usage.estimate` and `usage.evidence`;
  input-gated lines count only when their switch is on.
- **12 category leaves**: `aliexpress`, `patents`, `trademarks`,
  `telegram`, `pinterest`, `automotive`, `trade-data`, `myntra`, `etsy`,
  `bluesky`, `vk`, `github`.
- `test-inputs.json` rows (public, PII-free inputs), `CHAIN_COUNTS` rows for
  the multi-metered docs, estimate spot checks, `ids.lock.json` (+25,
  nothing else).

## Capabilities

- `apify-connector`.

## Non-goals

- The broken `crawlerbros/reddit-comment-scraper` and
  `kaitoeasyapi/premium-x-follower-scraper-following-data` endpoints are not
  removed here; the replacements sit beside them so maintainers decide.
- No `usage.consolidate`; no live tests; no new fixtures.
- No `schema/output.ts` mirrors; output is the provider's default row list.

## Impact

New endpoint trees, 12 category leaves, test rows. No engine, `shared/`,
`config.yml`, drift-suite or `ENGINE_VERSION` change.
