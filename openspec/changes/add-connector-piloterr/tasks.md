# Tasks: add-connector-piloterr

## 1. Provider

- [x] 1.1 provider.ts: auth the `x-api-key` header, baseUrl, 120 s timeouts, one `default` pool, provider-level PER_CALL 100 (no consolidate)

## 2. Endpoints (3)

- [x] 2.1 website-crawler: GET /v2/website/crawler, strict queryParams, PER_CALL 100
- [x] 2.2 website-rendering: GET /v2/website/rendering, strict queryParams, PER_CALL 200
- [x] 2.3 website-technology: GET /v2/website/technology, strict queryParams, PER_CALL 100

## 3. Fixtures + tests

- [x] 3.1 Synthetic happy and 401 chains per endpoint (shapes from the OpenAPI spec and Treg catalog live calls, 2026-11-09)
- [x] 3.2 Tests: happy (usage and payload), 401 (zero usage), input gates (required, unknown key), live gated on `PILOTERR_API_KEY`
- [ ] 3.3 When `PILOTERR_API_KEY` exists, record each endpoint and scenario with `deno task record` (required query input included), minimize the raw recordings into `connectors/piloterr/fixtures/` and wire them into the replay tests

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal / spec / tasks
- [x] 4.2 `connectors/ids.lock.json` updated
- [x] 4.3 Verify: fmt · lint · check · test · ids:check
