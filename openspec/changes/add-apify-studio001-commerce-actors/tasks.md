# Tasks: add-apify-studio001-commerce-actors

- [x] 1. Verify all 5 public `studio001/*` Apify Store actors (`PAY_PER_EVENT`,
      `GOLD` pricing, `builds/default` input & dataset field schemas, zero
      catalog overlap)
- [x] 2. Scaffold `schema/inputs.ts` and `schema/output.ts` from published build
      definitions (2026-12-09)
- [x] 3. Author all 5 `endpoint.ts` definitions with verified defaults, D29
      Business-tier rate cards, deduced estimates, and zero-charge error
      filtering
- [x] 4. Add `coupang` and `oliveyoung` category leaves in
      `connectors/categories.ts`
- [x] 5. Wire `connectors/apify/test-inputs.json`, `CHAIN_COUNTS`,
      `connectors/ids.lock.json`, and estimate spot checks in
      `connectors/apify/lifecycle.test.ts`
- [x] 6. Verify `deno task fmt`, `deno task lint`, `deno task check`,
      `deno task version:check`, full `deno task test`, double-compile
      determinism, and live pricing/coverage/schema drift check against all 5
      actors
