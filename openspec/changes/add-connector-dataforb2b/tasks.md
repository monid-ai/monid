# Tasks: add-connector-dataforb2b

## 1. Drill the vendor surface

- [x] 1.1 Capture the public reference for `POST /search/people`,
      `POST /search/companies` and `POST /enrich/profile`
      (docs.dataforb2b.ai, 2026-12-16)
- [x] 1.2 Pin the published card: 1 record per search result, per profile
      and per work email found; $0.03 per personal email and $0.15 per
      mobile number found, in contact credits; GitHub free
- [x] 1.3 Confirm `credits_used` on every successful response (records
      only), the `api_key` header, and the `{detail}` errors

## 2. Provider

- [x] 2.1 `provider.ts`: header auth, baseUrl, timeouts, the `records` and
      `contact_usd` pools, the `credits_used` consolidate,
      `output.fromError` over `{detail}`
- [x] 2.2 `schema/filters.ts`: the recursive filter grammar, one operator
      list per search

## 3. Endpoints (3)

- [x] 3.1 `search-people` — `count` required (1-5000), `rank_query`,
      `max_per_company`, one record per result
- [x] 3.2 `search-companies` — `count` required (1-1000), one record per
      result
- [x] 3.3 `enrich-profile` — one arm per `enrich_*` flag, composite per-item
      lines counted when non-null, its own consolidate

## 4. Verification

- [x] 4.1 6 provider-level chains (3 recorded, 3 synthetic), 18 replay tests
- [x] 4.2 `deno fmt --check`, `deno lint`, `deno task check`,
      `deno task ids:check` and `deno task test` green with no network
- [x] 4.3 Three ids added to `connectors/ids.lock.json`
- [x] 4.4 3 live tests gated on `DATAFORB2B_API_KEY` green against the
      current API (2026-12-16)
