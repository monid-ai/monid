# Tasks: add-connector-br-lookup

## 1. Decisions

- [x] 1.1 Scope is all 55 routes in `/.well-known/x402` (2026-12-07)
- [x] 1.2 Reuse the `government-data` category; no new leaf
- [x] 1.3 Keyless provider: empty credentials, pass-through `auth.inject`
- [x] 1.4 Every endpoint is `PER_CALL` at the catalog price; no consolidate
- [x] 1.5 Table-driven `provider.test.ts` instead of 55 endpoint test files
- [x] 1.6 No 200 fixture and no live tests (needs an x402 payment)

## 2. Build

- [x] 2.1 `provider.ts`, `schema/common.ts`, 55 `endpoints/*/endpoint.ts`
- [x] 2.2 `fixtures/unpaid-402.json`, a trimmed real unpaid response
- [x] 2.3 `provider.test.ts`
- [x] 2.4 55 ids added to `connectors/ids.lock.json`

## 3. Verify

- [x] 3.1 `deno task check`
- [x] 3.2 `deno task lint`
- [x] 3.3 `deno task test` (replay, no network)
- [x] 3.4 `deno task compiler:compile` and `deno task version:check`
- [x] 3.5 `deno fmt --check connectors/br-lookup`

## 4. Open

- [ ] 4.1 Record a paid `happy` fixture once Monid confirms how x402
      payment is attached at record time
