# Tasks: add-connector-serpwiz

## 1. Connector

- [x] 1.1 `provider.ts`: `X-API-Key` header auth,
      `https://api.serpwiz.com`, `default` pool ("SerpWiz queries"),
      60 s timeouts, no `consolidate` / `fromError`
- [x] 1.2 `v1/google/search` and `v1/google/maps` endpoint defs with
      strict query mirrors; flat `PER_CALL` 1 query each; maps 120 s
- [x] 1.3 Real fixtures recorded against the live API with a vendor key,
      trimmed (arrays capped at 2), plus a recorded 401; provider-level
      shared chains with `{{request.url}}`
- [x] 1.4 Replay, schema-gate and gated-live tests per endpoint
- [x] 1.5 Two ids added to `connectors/ids.lock.json`
- [x] 1.6 `deno task fmt`, `deno task check`, `deno task lint`,
      `deno task ids:check` and `deno task test` pass with no network
