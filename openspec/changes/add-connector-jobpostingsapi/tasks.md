# Tasks: add-connector-jobpostingsapi

## 1. Connector

- [x] 1.1 `provider.ts`: `x-api-key` header auth,
      `https://api.jobpostingsapi.com`, native `JobPostings credits` `default`
      pool (https://jobpostingsapi.com/pricing, verified 2026-12-10), and
      `fromError` digest (`msg` → `message` →
      `error`)
- [x] 1.2 Four endpoint defs (`search-jobs`, `get-job`, `company-jobs`,
      `detect-ats`) with `.strict()` input schemas and native-credit usage:
      search `1`/job, get-job `1`/record, company-jobs `COMPOSITE` (`1`/job +
      5-credit minimum only on non-empty `refresh=true`), detect-ats `FREE`;
      `0` credits on empty HTTP 200
- [x] 1.3 Trimmed production fixtures (`happy`, `empty`, `provider-error`)
      scrubbed of credentials and headers
- [x] 1.4 `provider.test.ts` (bundle compile, rate-card table, fixture
      provenance) plus endpoint-local `endpoint.test.ts` for all four
      endpoints (happy/empty/error replays, refresh minimum, `.strict()`
      schema gates with `page: 1` near twins, gated live shape tests)
- [x] 1.5 `connectors/ids.lock.json` updated via `deno task ids:check --update`
- [x] 1.6 `deno task check && deno task test && deno task compiler:compile`
      pass cleanly with zero network
