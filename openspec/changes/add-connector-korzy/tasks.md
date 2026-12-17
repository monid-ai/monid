# Tasks: add-connector-korzy

## 1. Provider & schemas

- [x] 1.1 `connectors/categories.ts`: add the `real-estate` leaf category
- [x] 1.2 `connectors/korzy/provider.ts`: Bearer auth, `https://api.korzy.co`,
      60 s / 70 s timeouts, `Korzy credits` pool, and net-credit
      `usage.consolidate` (`charged - refunded`)
- [x] 1.3 `connectors/korzy/schema/common.ts`: shared Zod fragments for all
      25 `at` layers, 28 `near` layers (`partialRecord`), `point`, `address`,
      `near` options, and non-owner `parcel` options

## 2. Endpoints (4)

- [x] 2.1 `GET /v1/layers` (`korzy#v1/layers`): `FREE`
- [x] 2.2 `POST /v1/lookup` (`korzy#v1/lookup`): `COMPOSITE` (`lookup` flat 1,
      `layer` per unit 1, `terrain` per unit 2) with `estimate` and `evidence`
- [x] 2.3 `POST /v1/batch` (`korzy#v1/batch`): `COMPOSITE` (`item` per unit 1,
      `layer` per unit 1, `terrain` per unit 2) with `estimate` and `evidence`
- [x] 2.4 `GET /v1/records/{id}` (`korzy#v1/records/{id}`): `PER_CALL` 1

## 3. Fixtures, tests & verification

- [x] 3.1 Record live chains against `https://api.korzy.co` via
      `deno task record` and consolidate into `connectors/korzy/fixtures/`
- [x] 3.2 Write `provider.test.ts` and per-endpoint `endpoint.test.ts` (replay
      + gated live tests)
- [x] 3.3 Run `deno task ids:check --update` and commit `connectors/ids.lock.json`
- [x] 3.4 Verify `deno fmt --check`, `deno lint`, `deno task check`,
      `deno task ids:check`, `deno task version:check`, `bash scripts/test-ci.sh`,
      double-compile determinism, and `deno task test:live`
