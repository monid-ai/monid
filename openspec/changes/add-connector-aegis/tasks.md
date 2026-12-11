# Tasks: add-connector-aegis

## 1. Provider + schemas

- [x] 1.1 provider.ts: Bearer auth, base URL (D1), 45 s timeouts (D7),
      one `default` pool (no consolidate), notes incl. the 404 (D3)
- [x] 1.2 schema/filters.ts: filters shared by search and stats
- [x] 1.3 schema/common.ts: `zNoQuery` (D4)
- [x] 1.4 `risk-events` leaf in connectors/categories.ts (D6)

## 2. Endpoints (5)

- [x] 2.1 events/search: POST, strict body, PER_CALL 1
- [x] 2.2 events/get: GET, pinned identity (D5), PER_CALL 1
- [x] 2.3 events/stats: POST, strict body, `group_by` enum, PER_CALL 1
- [x] 2.4 taxonomy: GET, FREE
- [x] 2.5 coverage: GET, FREE

## 3. Fixtures + tests

- [x] 3.1 Recorded happy chains for all five (live key, 2026-12-11)
- [x] 3.2 Recorded `provider-error` (invalid key → 404) for all five,
      `not-found` for events/get
- [x] 3.3 Tests per endpoint: happy (whole usage, whole output against
      the fixture body), provider error, schema gate with a passing
      near-twin, live gated on AEGIS_API_KEY (shape, not amounts)

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal / design / spec
- [x] 4.2 ids.lock.json: the five ids
- [x] 4.3 Verify: fmt · lint · check · test
