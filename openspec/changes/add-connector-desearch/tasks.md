# Tasks: add-connector-desearch

## 1. Connector

- [x] 1.1 `provider.ts`: raw `Authorization` header auth,
      `https://api.desearch.ai`, US-dollar credit pool, `cost_usd`
      consolidate (claims and strips the four billing fields from object
      bodies), provider-level `fromError`
- [x] 1.2 Five endpoint defs with strict per-endpoint input mirrors of the
      vendor OpenAPI (`https://api.desearch.ai/openapi.json`)
- [x] 1.3 Rates pinned from `https://api.desearch.ai/pricing.json`
      (2026-12-08); X search unique-post count with the 10-post floor;
      empty web search unbilled; extract js surcharge
- [x] 1.4 Real fixtures recorded with a vendor key (`deno task record`,
      trimmed) + a recorded 401; synthetic chains for empty, duplicate
      and js cases
- [x] 1.5 Replay, estimate, schema-gate and gated-live tests per endpoint
- [x] 1.6 `deno task check && deno task test` pass with no network;
      `deno task ids:check --update` committed
