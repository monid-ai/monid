# Tasks: add-connector-findspacemobile

## 1. Provider and endpoints

- [x] 1.1 `provider.ts`: bearer auth, `/api/monid/v1` baseUrl, dollar pool
- [x] 1.2 `GET /filings` search, $0.01 PER_CALL, pageSize max 25
- [x] 1.3 `GET /filings/{id}` with paginated stored text, $0.03 or zero
- [x] 1.4 `GET /profiles` regulatory profile, $0.05 PER_CALL

## 2. Fixtures and tests

- [x] 2.1 Synthetic fixtures for happy, empty, no-text, and 401 paths
- [x] 2.2 Replay tests; live tests gated on credentials
- [x] 2.3 `deno task ids:check --update`

## 3. Verification

- [x] 3.1 `deno task check && deno task ids:check && deno task test`
