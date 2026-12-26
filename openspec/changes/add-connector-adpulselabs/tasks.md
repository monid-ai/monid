# Tasks: add-connector-adpulselabs

## 1. Connector

- [x] 1.1 `provider.ts`: `X-Monid-Secret` header auth,
      `https://api.openagentgateway.shop`, `default` pool ("US dollars"),
      45 s timeouts, no `consolidate` / `fromError`
- [x] 1.2 Eight synchronous GET endpoint defs with strict input mirrors
      and flat `PER_CALL` billing (`$0.0005` or `$0.001`)
- [x] 1.3 Live fixtures recorded against `https://api.openagentgateway.shop`,
      trimmed and PII-scrubbed, plus recorded 401 unauthorized chains;
      provider-level shared chains with `{{request.url}}` /
      `{{request.origin}}` bindings and zero secrets
- [x] 1.4 Provider catalog suite (`provider.test.ts`) plus replay,
      schema-gate, and gated-live tests per endpoint (`endpoint.test.ts`)
- [x] 1.5 Eight endpoint IDs added to `connectors/ids.lock.json`
- [x] 1.6 `deno task fmt --check`, `deno task check`, `deno task lint`,
      `deno task ids:check`, `deno task version:check`,
      `deno task compiler:compile`, and `deno task test` pass
