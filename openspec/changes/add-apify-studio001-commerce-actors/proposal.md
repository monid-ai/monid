# Proposal: add-apify-studio001-commerce-actors

## Why

Monid's catalog has no coverage for Coupang Korea, Olive Young Global/Korea
K-Beauty, or the Shopify App Store, and its `tiktok-shop` category has no
best-seller/GMV ranking or seller-storefront catalog endpoints. This change adds
five public `PAY_PER_EVENT` Apify Store actors published by `studio001`
(Studio 001) to fill those exact gaps under the existing `apify` provider.

Every actor is `PAY_PER_EVENT` with a published Business-tier (`GOLD`) card,
published `storages.dataset.fields`, and a `300s` default timeout matching the
provider's default budget, so each endpoint is pure endpoint data with zero
schema, compiler, or engine changes.

## What Changes

- **5 endpoints under `connectors/apify/endpoints/`:**
  - `tiktok/tiktok-shop-best-sellers-scraper` (`apify#studio001/tiktok-shop-best-sellers-scraper`)
  - `tiktok/tiktok-shop-seller-store-scraper` (`apify#studio001/tiktok-shop-seller-store-scraper`)
  - `oliveyoung/oliveyoung-global-kr-beauty-api` (`apify#studio001/oliveyoung-global-kr-beauty-api`)
  - `coupang/coupang-search-detail-pro-api` (`apify#studio001/coupang-search-detail-pro-api`)
  - `shopify/shopify-app-store-intel-api` (`apify#studio001/shopify-app-store-intel-api`)
- **Scaffolded input & output mirrors.** `schema/inputs.ts` and
  `schema/output.ts` are scaffolded from each actor's published build definition
  (`/v2/acts/studio001~<slug>/builds/default`, token-free, 2026-12-09).
- **Exact D29 rate cards & zero-charged error filtering.** Every published
  charge event is modeled at its Business-tier (`GOLD`) rate read from
  `/v2/acts/studio001~<slug>` on 2026-12-09. Every `usage.evidence` function
  excludes diagnostic/error rows (`status != "ok"`), matching each actor's
  charge sites.
- **2 new retailer category leaves** in `connectors/categories.ts`: `coupang`
  and `oliveyoung` (reusing existing `tiktok-shop`, `app-stores`, and
  `company-reviews`).
- **`test-inputs.json`, `CHAIN_COUNTS`, `ids.lock.json`, and estimate spot
  checks** in `connectors/apify/lifecycle.test.ts`.

## Capabilities

- `apify-connector`.

## Non-goals

- No engine, `shared/`, `config.yml`, `scripts/`, or `ENGINE_VERSION` changes.
- No `usage.consolidate` (the `apify` provider settles on the declared card).
- No new fixtures — the provider's shared chains serve every new endpoint.

## Impact

Five new Apify endpoint trees, two category leaves, test inputs, lock entries,
and estimate spot checks. Zero contract-surface changes.
