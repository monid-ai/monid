# Tasks: add-connector-chartquery

## 1. Provider

- [x] 1.1 provider.ts: auth the `x-api-key` header, baseUrl, 60 s timeouts, one credit pool, PER_CALL (no consolidate)

## 2. Endpoints (4)

- [x] 2.1 chart: GET /v1/chart, strict queryParams, share=true, 5 credits
- [x] 2.2 qrcode: GET /v1/qrcode, strict queryParams, share=true, 3 credits
- [x] 2.3 barcode: GET /v1/barcode, strict queryParams, share=true, 3 credits
- [x] 2.4 diagram: GET /v1/diagram, strict queryParams, share=true, 5 credits

## 3. Fixtures + tests

- [x] 3.1 Synthetic happy and 401 chains per endpoint
- [x] 3.2 Tests: happy (usage, share sent, payload), 401 (zero usage), input gates (required, unknown key, share), live gated on `CHARTQUERY_API_KEY`
- [ ] 3.3 Replace synthetic fixtures via `deno task record` when `CHARTQUERY_API_KEY` exists

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal / spec / tasks
- [x] 4.2 `connectors/ids.lock.json` updated
- [x] 4.3 Category leaf `charts` added
- [x] 4.4 Verify: fmt · lint · check · test · ids:check
