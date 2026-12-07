# Tasks: add-connector-newscatcher

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI
      (`https://api.newscatcherapi.com/news-api/openapi.json`, v1.3.14,
      2026-12-04): host `https://api.newscatcherapi.com`, `x-api-key`
      header, 3 GET operations in scope
- [x] 1.2 Read the rate card
      (`https://www.newscatcherapi.com/docs/get-started/credits-and-pricing`,
      2026-12-04): search 1 / 5 / 10 NCC by effort, articles 5 per page,
      story 1, only 2xx charged, empty successes charged; no usage field
      in any of the three responses
- [x] 1.3 Open each `docsUrl` and the `homepageUrl`; keep only URLs that
      answer 200 without a redirect (2026-12-04: all five)
- [x] 1.4 With a key: check how the vendor takes list filters. Measured
      2026-12-07: a repeated key is HTTP 422 ("sent more than once"), so
      the provider joins arrays to one comma-separated value

## 2. Provider

- [x] 2.1 `connectors/newscatcher/schema/common.ts`: the list fragment
      and the six publisher / language / country filters, `zNoQuery`
- [x] 2.2 `connectors/newscatcher/provider.ts`: meta and note,
      `presets.auth.header("x-api-key")`, base URL, 60 s / 75 s, the
      `default` pool, one CSV-join `toRequest`. No lifecycle, `consolidate`,
      provider-level quantities fn, or output hook

## 3. Endpoints (3)

- [x] 3.1 `search`: mirror, `effort` defaulted at the binding,
      `PER_UNIT·CREDIT` with its own estimate and evidence
- [x] 3.2 `articles`: mirror, `PER_CALL` 5
- [x] 3.3 `story`: path and query mirrors, `PER_CALL` 1

## 4. Verify the shape

- [x] 4.1 `deno task compiler:compile`: 3 docs; every input field
      described
- [x] 4.2 `deno task engine:estimate`: search 1 / 5 / 10 / 5 (low,
      medium, high, unset), articles 5, story 1

## 5. Tests

- [x] 5.1 `provider.test.ts`: the literal rate table whose key set equals
      the three ids; one host, one header, one shared CSV-join
      `toRequest`, no meter or other hooks; fn
      provenance; estimates; strict gates with passing near twins; meta
- [x] 5.2 Endpoint tests: happy (usage deep-equalled, output untouched),
      `effort=medium` on the wire when omitted, an empty search still
      charged (synthetic chain), the requested effort billed even when the
      response reports another, 401 / 404 zero-billed, a schema gate with
      a passing near twin per endpoint,
      `languages` joined to one comma-separated key on the wire, and live tests gated on
      `NEWSCATCHER_API_KEY`

## 6. Fixtures

- [x] 6.1 Every chain recorded live with `deno task record` (2026-12-07)
      into each endpoint's `fixtures/`: search low and default medium,
      an articles page with two languages, a story and an unknown story,
      and a 401 per endpoint (recorded with an invalid key). Headers are
      never recorded, so no credential is in any fixture
- [x] 6.2 `deno task test:live connectors/newscatcher/` passes against the
      live API (17 passed)

## 7. Wiring

- [x] 7.1 The three `newscatcher#` lines added to
      `connectors/ids.lock.json`
- [x] 7.2 `deno task fmt` on this change's files, `lint`, `check`,
      `test`

## 8. Follow-ups

- [ ] 8.1 Hosted side: a broker rate card row for the `default` pool
      (NewsCatcher credits) and the credential variable
      (`NEWSCATCHER_API_KEY`)
- [ ] 8.2 The Agent API (`POST /agent/runs` and its reads) through the
      async run protocol, in its own change
