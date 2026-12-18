# Proposal: add-apify-shopee-actors

## Why

The apify connector carries Amazon, Google Shopping, and TikTok commerce
coverage but nothing for Shopee, the marketplace that leads Southeast Asia
(Indonesia, Thailand, Malaysia, Singapore, the Philippines, Vietnam) and has a
large Brazilian business. The connector's async actor-run lifecycle already
lives once at provider level, so Shopee coverage is pure endpoint data — meta
+ start request + input mirror + usage model — exactly like the existing
Amazon/TikTok endpoints. Issue monid-ai/monid#140 proposed the actors and
verified them on the Store.

## What Changes

- **Four endpoints under `connectors/apify/endpoints/shopee/`**, each a pure
  doc on the existing provider lifecycle (no engine, provider, or
  `shared/` change):
  - `apify#gio21/shopee-scraper` — products by keyword, shop URL, category
    URL, or one shorthand `location`; hard `maxItems` cap across every input;
    eight markets.
  - `apify#xtracto/shopee-scraper` — all-in-one: keyword, any URL, product
    detail by ids, category, shop listing; `mode` required by the actor;
    eleven markets.
  - `apify#zen-studio/shopee-product-detail-scraper` — full product detail by
    URL, with an input-gated per-review add-on.
  - `apify#zen-studio/shopee-product-reviews-scraper` — full review history by
    URL, one row per review.
- **Scaffolded mirrors** (`schema/inputs.ts`), generated from each actor's
  published input schema on 2026-12-15 and curated only where the scaffold
  emits `z.any()` for a published `stringList`. No `schema/output.ts`: none of
  the four actors publishes `storages.dataset.fields`, which is the only
  surface the scaffold mirrors (design D29).
- **Whole published cards** (D29), pinned at the Business-tier (GOLD) rates
  read from `/v2/acts/{id}` `pricingInfo` on 2026-12-15, including the
  platform's `apify-default-dataset-item` line wherever it is published.
- **Two counting rules the cards need:** a hard product cap is the estimate
  (both catalogue-wide actors), and the detail actor's review add-on settles
  on each product row's own `reviewsFetched` counter because its reviews land
  in a dataset the connector's actor-runs path never reads (D3).
- **One category leaf** (`shopee`), added in the same PR as the endpoints that
  need it.
- `test-inputs.json` rows, `CHAIN_COUNTS` rows for the two multi-metered docs,
  estimate spot checks per archetype, and one settle test for the gated
  add-on.

## Capabilities

- `apify-connector`.

## Non-goals

- No live tests and no new fixtures: the provider's shared `run-succeeded` /
  run-failure chains serve every new doc.
- No drift-suite edit: every line these four cards need already joins by the
  derived `normalizeEventName` transform, and no published event stays
  unmodeled (so no `EXCLUDED` entry).
- No `usage.consolidate` — the apify provider settles on the declared card
  (owner decision 2026-09-17).
- Other Shopee actors on the Store (the `jistudio` submission in the issue
  thread, `zen-studio` shop-level actors) are out of scope for this change.

## Impact

Four new endpoint trees, one category leaf, `test-inputs.json` +
`lifecycle.test.ts` rows, `ids.lock.json` (+4 ids). No engine,
`shared/`, `config.yml`, or `ENGINE_VERSION` change.
