# Tasks: add-connector-newscatcher

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI
      (`https://api.newscatcherapi.com/news-api/openapi.json`, v1.3.14,
      2026-12-04): host `https://api.newscatcherapi.com`, `x-api-key`
      header, `GET /news-api/search` in scope
- [x] 1.2 Read the rate card
      (`https://www.newscatcherapi.com/docs/get-started/credits-and-pricing`,
      2026-12-04): search 1 / 5 / 10 NCC by the requested effort, only 2xx
      charged, empty successes charged; no usage field in the response
- [x] 1.3 Open the `docsUrl`s and the `homepageUrl`; keep only URLs that
      answer 200 without a redirect
- [x] 1.4 With a key: check how the vendor takes list filters. Measured
      2026-12-07: a repeated key is HTTP 422 ("sent more than once"), so
      the provider joins arrays to one comma-separated value

## 2. Provider

- [x] 2.1 `connectors/newscatcher/schema/common.ts`: the list fragment
      and the six publisher / language / country filters
- [x] 2.2 `connectors/newscatcher/provider.ts`: meta and note,
      `presets.auth.header("x-api-key")`, base URL, 60 s / 75 s, the
      `default` pool, one CSV-join `toRequest`. No lifecycle,
      `consolidate`, provider-level quantities fn, or output hook

## 3. Endpoint

- [x] 3.1 `search`: mirror, `effort` defaulted at the binding,
      `PER_UNIT·CREDIT` with its own estimate and evidence

## 4. Tests

- [x] 4.1 `provider.test.ts`: the literal rate table whose key set equals
      the one id; one host, one header, the CSV-join `toRequest`, no
      meter or other hooks; fn provenance; estimates by effort; strict
      gates with a passing near twin; meta
- [x] 4.2 `endpoints/search/endpoint.test.ts`: happy (usage
      deep-equalled, output untouched), `effort=medium` on the wire when
      omitted, `languages` joined to one comma-separated key on the wire,
      an empty search still charged (synthetic chain), the requested
      effort billed even when the response reports another, 401
      zero-billed, a schema gate with a passing near twin, and a live test
      gated on `NEWSCATCHER_API_KEY`

## 5. Fixtures

- [x] 5.1 Chains recorded live with `deno task record` (2026-12-07 and
      2026-12-08): search at low and default medium effort, a search with
      two languages, and a 401 recorded with an invalid key. Headers are
      never recorded, so no credential is in any fixture. One synthetic
      chain (`synthetic-search-empty.json`) empties a recorded response's
      `results`
- [x] 5.2 `deno task test:live connectors/newscatcher/` passes against the
      live API

## 6. Wiring

- [x] 6.1 The `newscatcher#news-api/search` line added to
      `connectors/ids.lock.json`
- [x] 6.2 `deno task fmt` on this change's files, `lint`, `check`,
      `test`

## 7. Follow-ups

- [ ] 7.1 Hosted side: a broker rate card row for the `default` pool
      (NewsCatcher credits) and the credential variable
      (`NEWSCATCHER_API_KEY`)
- [ ] 7.2 More News API reads (articles, story) if NewsCatcher lists
      them on the shared key later
- [ ] 7.3 The Agent API (`POST /agent/runs` and its reads) through the
      async run protocol, in its own change
