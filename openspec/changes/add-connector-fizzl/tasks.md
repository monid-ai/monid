# Tasks: add-connector-fizzl

## 1. Connector

- [x] 1.1 `provider.ts`: `X-API-Key` header auth, USD pool, flat PER_CALL
      $0.01, 30 s timeouts, no provider baseUrl
- [x] 1.2 Four endpoint defs with per-endpoint `request.baseUrl`; Doctor
      preflight overrides the model to $0.001; Ichimoku pins `endpoint`
- [x] 1.3 Input schemas mirror each published OpenAPI (2026-12-16)
- [x] 1.4 Category leaf `agent-payment-safety`
- [x] 1.5 Synthetic fixtures: one happy and one 401 chain per endpoint
- [x] 1.6 Replay, provider-error, near-valid-rejection and gated-live tests
      per endpoint; provider test pins ids, hosts, auth and prices
- [x] 1.7 `deno task check && deno task ids:check && deno task test` pass
      with no network
- [ ] 1.8 Record real fixtures with a Monid partner key once issued
