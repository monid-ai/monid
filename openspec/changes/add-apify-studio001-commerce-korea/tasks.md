# Tasks: add-apify-studio001-commerce-korea

## 1. Inspect actors & pricing

- [x] 1.1 Inspect live `GET /v2/acts/studio001~*` and `/builds/default` on
      2026-12-09 for all 8 actors: confirm public visibility, 256 MB RAM /
      300 s timeout, `PAY_PER_EVENT` GOLD rates, input defaults, and
      published `storages.dataset.fields`
- [x] 1.2 Audit each actor's billing sites, row discriminators, and
      zero-charge error-row markers

## 2. Schemas

- [x] 2.1 Scaffold `schema/inputs.ts` and `schema/output.ts` via
      `deno task apify:scaffold` for all 8 actors
- [x] 2.2 Unquote identifier keys and curate `stringList` arrays from
      `z.array(z.any())` to `z.array(z.string())`

## 3. Endpoints (8)

- [x] 3.1 TikTok Shop (`tiktok/`): `tiktok-shop-products-sellers-api`,
      `tiktok-shop-best-sellers-scraper`, `tiktok-shop-seller-store-scraper`
- [x] 3.2 Korea commerce & community (`coupang/`, `oliveyoung/`, `naver/`):
      `coupang-search-detail-pro-api`, `oliveyoung-global-kr-beauty-api`,
      `naver-blog-cafe-pro-scraper`
- [x] 3.3 SaaS & ads intelligence (`shopify/`, `google/`):
      `shopify-app-store-intel-api`, `google-ads-transparency-direct-rpc`

## 4. Wiring, tests & verification

- [x] 4.1 Add `coupang` and `oliveyoung` category leaves in
      `connectors/categories.ts`
- [x] 4.2 Add `test-inputs.json` rows, `CHAIN_COUNTS` entries, `ids.lock.json`
      entries (+8), and estimate/gating/zero-charge tests in
      `connectors/apify/lifecycle.test.ts`
- [x] 4.3 Verify: `deno fmt`, `deno task lint`, `deno task check`,
      `deno task test`, double-compile byte-identity, `ids:check`,
      `version:check`, `drift --provider apify`, and live `engine:run` smoke
