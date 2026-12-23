# Tasks

- [x] Endpoints, schemas, recorded fixtures and replay tests
- [x] Rate table in provider.test.ts
- [x] ids.lock.json
- [x] `deno task check` and `deno task test`
- [x] Align with prod (2026-12-22): receipt billing, the 2026-12-22 card,
      `case-statutes`, resolve `text`, judge `include=stats`, prod input
      schemas and descriptions
- [x] Bill nothing when the receipt is 0 or absent, on the fixed-price
      reads too (prod: zero units bill $0)
- [x] A 401 recording for `case-statutes` (2026-12-22, a deliberately
      invalid key, so nothing was charged) and its provider-error test
