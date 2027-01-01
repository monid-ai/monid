# Tasks: add-connector-attiqolabs

- [x] 1. Verify AttiqoLabs REST contract (`POST /v1/run/:toolId`, UUID `Idempotency-Key`, `{ version: 1, max_price_paise, payload }`, `charged_paise` receipt).
- [x] 2. Author `connectors/attiqolabs/provider.ts` and shared closed-term usage hooks in `connectors/attiqolabs/schema/receipt.ts`.
- [x] 3. Author all 5 endpoints with explicit slugs, faithful input schemas (`z.iso.date()` for `compliance-deadlines.date`), and honest scope limits in `meta.description`.
- [x] 4. Record trimmed, header-free live replay fixtures (happy, `state_not_found`, `401 invalid_credential`) for all 5 endpoints.
- [x] 5. Add full-output happy assertions, `401` provider-error replay tests, schema-gate rejecting/passing pairs, shape-only live tests, and `connector.test.ts` `testBundle` fn-provenance test.
- [x] 6. Update `connectors/ids.lock.json` and pass `deno fmt --check`, `deno lint`, `deno task check`, `deno task ids:check`, `deno task version:check`, `deno task compiler:compile`, and replay/compiler/fixture-size tests.
