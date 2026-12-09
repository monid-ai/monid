# apify-connector (delta)

## ADDED Requirements

### Requirement: studio001 commerce actors are pure endpoint data on the apify provider
Each of the five `apify#studio001/*` docs SHALL declare `endpoint` as
`/studio001/<slug>`, `request.path` as `/v2/acts/studio001~<slug>/runs`, an input
binding over the scaffolded mirror, the scaffolded output schema, and a
`usage.model` covering every published charge event at its Business-tier
(`GOLD`) rate. No `studio001` doc SHALL declare a lifecycle, `input.toRequest`,
`output.fromResponse`, or `usage.consolidate`.

#### Scenario: Shared chain settles the derived fold
- **WHEN** any `studio001` doc replays the provider's `run-succeeded` chain with
  its `test-inputs.json` body
- **THEN** it settles 200 with usage equal to the model's fold over its
  `CHAIN_COUNTS` (or `{key: 2}` for single-metered docs), `actor_start: 1`, and
  two output rows

### Requirement: Zero-charged error rows and mode/enrichment evidence splitting
Each `studio001` `usage.evidence` function SHALL count only rows whose `status`
is `"ok"` (or absent in synthetic fixtures) and SHALL split multi-metered actors
by their published row discriminator (`record_type` for
`tiktok-shop-seller-store-scraper`, `mode` for `coupang-search-detail-pro-api`,
and `recordType` for `shopify-app-store-intel-api`).

#### Scenario: Input-gated enrichment selects the billed line
- **WHEN** `apify#studio001/tiktok-shop-seller-store-scraper` is estimated with
  `includeSkuDetails: true`
- **THEN** the estimate promises `store_pdp_enriched` rather than
  `store_product_scraped`

#### Scenario: Mixed search and detail inputs estimate both Coupang lines
- **WHEN** `apify#studio001/coupang-search-detail-pro-api` is estimated with
  `mode: "search"`, one query, `maxProductsPerQuery: 10`, and one `productUrls`
  entry
- **THEN** the estimate promises `product_scraped: 10` and `product_detail: 1`
