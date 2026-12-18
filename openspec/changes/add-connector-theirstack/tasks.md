# Tasks: add-connector-theirstack

## 1. Provider

- [x] 1.1 `provider.ts`: meta + 2 notes, bearer preset, the API host,
      timeouts 90 s / 95 s, the credits pool, `fromError` for
      `{error: {code, title, description}}`
- [x] 1.2 `schema/`: job search, company search and company keyword
      mirrors generated from the OpenAPI document; account-scoped,
      deprecated and internal fields left out

## 2. Endpoints (8)

- [x] 2.1 `v1/jobs/search` — PER_UNIT·RESULT 1, `limit` 25 at the binding
- [x] 2.2 `v1/companies/search` — PER_UNIT·RESULT 3, `limit` 25 at the
      binding
- [x] 2.3 `v1/jobs/search/count`, `v1/companies/search/count` —
      PER_UNIT·RESULT 1, 0|1 on the total
- [x] 2.4 `v1/companies/technologies`, `v1/companies/buying_intents` —
      PER_UNIT·RESULT 3, 0|1 on `data`
- [x] 2.5 `v0/catalog/keywords`, `v0/catalog/locations` — FREE, query
      params

## 3. Verify

- [x] 3.1 Fixtures recorded live (2026-12-07), minimized into shared
      chains; `X-Credits-Charged` matched the fold on every recording
- [x] 3.2 `provider.test.ts`: the id set, one inject and one error
      digest, the rate card, the bearer header and body on the wire, the
      repeated-key query encoding
- [x] 3.3 Per-endpoint replay suites (bill, empty, refusal, estimate,
      gate) and live tests gated on `THEIRSTACK_CREDENTIALS_API_KEY`
- [x] 3.4 `deno task check && deno task test` green with no network
