# Tasks: add-connector-trencherai

## 1. Connector

- [x] 1.1 `provider.ts`: empty credential shape + identity `inject`
      (x402-native, no key), base URL `https://api.aitrencher.xyz`,
      `default` USD pool, provider-level `fromError` naming the 402
- [x] 1.2 Eleven endpoint defs with strict query mirrors of the live
      OpenAPI; flat PER_CALL at the published prices
- [x] 1.3 Fixtures: live 402 challenges recorded with `deno task
      record`; 200 bodies from the seller's bazaar output example
      (`synthetic-`)
- [x] 1.4 Replay, 402 and schema-gate tests per endpoint; live tests
      opt-in via `TRENCHERAI_LIVE=1` (unpaid 402 only)
- [x] 1.5 Eleven ids added to `connectors/ids.lock.json`
- [x] 1.6 `deno fmt --check`, `deno lint`, `deno task check`,
      `deno task ids:check`, `deno task version:check` and
      `scripts/test-ci.sh` pass with no network
- [ ] 1.7 Reviewers: decide how hosted Monid pays an x402 upstream for a
      catalog connector (see #85, #88)
