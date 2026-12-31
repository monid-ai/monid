# Tasks: add-connector-fcc-filing-alerts

## 1. Provider and endpoints

- [x] 1.1 `provider.ts`: `X-API-Key` auth, `/api/monid/v1` baseUrl, dollar pool
- [x] 1.2 `GET /filings/search`, $0.01 PER_CALL, limit max 25
- [x] 1.3 `GET /filings/{id}` with paged stored text, $0.03 only when
      `hasStoredText` and `billable` are both true, else $0

## 2. Fixtures and tests

- [x] 2.1 Synthetic fixtures for happy, empty, no-text, mixed billing
      flags, and 401 paths
- [x] 2.2 Replay tests; live tests gated on credentials and assert
      response shape
- [x] 2.3 `deno task ids:check --update`

## 3. Verification

- [x] 3.1 `deno task check && deno task ids:check && deno task test`
