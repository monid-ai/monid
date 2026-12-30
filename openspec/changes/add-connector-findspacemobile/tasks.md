# Tasks: add-connector-findspacemobile

## 1. Provider and endpoints

- [x] 1.1 `provider.ts`: `X-API-Key` auth, `/api/monid/v1` baseUrl, dollar pool
- [x] 1.2 `GET /fcc-filings` search, $0.01 PER_CALL, limit max 25
- [x] 1.3 `GET /fcc-filing` with paged stored text, $0.03 or zero
- [x] 1.4 `GET /regulatory-profile` regulatory profile, $0.05 PER_CALL
- [x] 1.5 `GET /satellite-positions`, $0.02 when billable, else $0
- [x] 1.6 `GET /spectrum-map`, $0.03 when billable, else $0

## 2. Fixtures and tests

- [x] 2.1 Synthetic fixtures for happy, empty, no-text, and 401 paths
- [x] 2.2 Replay tests; live tests gated on credentials
- [x] 2.3 `deno task ids:check --update`

## 3. Verification

- [ ] 3.1 `deno task check && deno task ids:check && deno task test`
