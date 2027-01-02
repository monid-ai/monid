# Tasks: add-connector-village

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI
      (`https://docs.village.ai/api-reference/openapi.json`, 2026-12-15):
      17 operations in scope (the 11 people finders read 2026-12-22), host `https://api.village.ai`, app secret key in `secret-key`
- [x] 1.2 Read the price sheet
      (`https://docs.village.ai/api-reference/price-sheet`, 2026-12-15)
      and pin each endpoint's draw as a literal in `provider.test.ts`
- [x] 1.3 Mark every input that answers from the key owner's own network
      or contacts, and close it at the binding

## 2. Connector

- [x] 2.1 `connectors/village/provider.ts`: `secret-key` header auth, base URL,
      timeouts, one `default` credit pool
- [x] 2.2 17 endpoints, each `schema/inputs.ts` a faithful mirror and
      every tightening at the binding
- [x] 2.3 Synthetic fixtures built from the response schemas (fictional
      people and companies on example.com / example.org), each with a
      `synthetic-` prefix
- [x] 2.4 Replay tests per endpoint: happy, miss, provider error, the
      input gate; a provider test for the rate table, the wire (`secret-key` alone,
      `scope: "global"`, `search_deeper: true`) and fn
      interning
- [x] 2.5 `connectors/ids.lock.json` gains the 17 ids

- [x] 2.6 The 11 people finders share one schema and billing module
      (`schema/finders.ts`), one set of fixtures and one table-driven
      test (`finders.test.ts`)

## 3. Verify

- [x] 3.1 `deno task check`, `deno task lint`, `deno fmt --check`
- [x] 3.2 `bash scripts/test-ci.sh`
- [ ] 3.3 With a key (`VILLAGE_CREDENTIALS_API_KEY`): `deno task test:live`
      and replace the synthetic fixtures with `deno task record` runs
