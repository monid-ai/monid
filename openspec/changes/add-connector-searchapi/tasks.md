# Tasks: add-connector-searchapi

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, `https://www.searchapi.io/api/v1`,
      `default` pool, leaf `PER_CALL` at 1 search, `fromError` (`error`
      then `message`)
- [x] 1.2 16 endpoint defs, each with its public `endpoint`, a strict
      query schema mirroring the vendor docs, and a `toRequest` that adds
      the `engine` value
- [x] 1.3 Real fixtures recorded with a vendor key (`deno task record`,
      trimmed), plus a recorded 401 and a recorded no-results 200
- [x] 1.4 Happy, provider-error, schema-gate and gated-live tests per
      endpoint
- [x] 1.5 `deno task ids:check --update`
- [x] 1.6 `deno task check && deno task ids:check && deno task test` pass
      with no network
