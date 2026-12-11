# Tasks: add-connector-realtyapi

## 1. Connector

- [x] 1.1 `provider.ts`: header auth, per-endpoint hosts, credits pool,
      PER_UNIT·RESULT model + one-call estimate + generic 0|1 evidence,
      `fromError`
- [x] 1.2 `schema/zillow.ts`, `schema/realtor.ts`: shared search mirrors
- [x] 1.3 15 endpoint defs + strict per-endpoint input schemas; identities
      `/<site>/<native path>`
- [x] 1.4 `real-estate` category leaf; ids.lock.json entries
- [x] 1.5 Synthetic fixtures (happy + miss per endpoint, upstream failure,
      key-check failures) and `test-inputs.json`
- [x] 1.6 Provider-level suite `connector.test.ts`: catalog, shared fns,
      replay, gates, gated live run
- [ ] 1.7 Real fixtures recorded with a vendor key (`deno task record`,
      trimmed)
- [x] 1.8 `deno task check && deno task test` pass with no network
      (heygen's voices/clone schema-gate test hangs on `main` too and was
      run separately with `--ignore=connectors/heygen`)
