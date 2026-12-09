# Tasks: add-connector-jobpostingsapi

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth,
      `https://api.jobpostingsapi.com`, US-dollar `default` pool, shared
      `RESULT: 1` estimate, and `fromError` digest (`msg` → `message` →
      `error`)
- [x] 1.2 Four endpoint defs (`search-jobs`, `get-job`, `company-jobs`,
      `detect-ats`) with `.strict()` input schemas and `0 | 1` `RESULT`
      evidence hooks (`$0.0015`, `$0.0010`, `$0.0015`, `$0.0010`; `$0` on
      empty HTTP 200)
- [x] 1.3 Trimmed production fixtures (`happy`, `empty`, `provider-error`)
      scrubbed of credentials and headers
- [x] 1.4 `provider.test.ts`: literal rate table, `fnTable` interning check,
      happy/empty/error replay tests, `.strict()` schema gates, and gated live
      test
- [x] 1.5 `connectors/ids.lock.json` updated via `deno task ids:check --update`
- [x] 1.6 `deno task check && deno task test && deno task compiler:compile`
      pass cleanly with zero network
